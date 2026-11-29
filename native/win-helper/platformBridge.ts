import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { AudioDeviceInfo, PermissionStatus, TargetSnapshot } from '../../shared/types';
import type { InsertAttemptResult } from '../../server/src/session/sessionController';

const execFileAsync = promisify(execFile);

export function getOsSettingsDeepLink(
  platform: NodeJS.Platform,
  pane: 'microphone' | 'accessibility'
): string {
  if (platform === 'darwin') {
    return pane === 'microphone'
      ? 'x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone'
      : 'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility';
  }
  if (platform === 'win32') {
    return pane === 'microphone' ? 'ms-settings:privacy-microphone' : 'ms-settings:easeofaccess-keyboard';
  }
  return '';
}

export function sanitizePlainTextForInsertion(text: string): string {
  // Never emit carriage returns, newlines, or control bytes that could submit forms or trigger Enter (U13)
  return text.replace(/[\r\n\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseTargetSnapshotJson(rawJson: string): TargetSnapshot | null {
  try {
    const parsed = JSON.parse(rawJson.trim()) as Partial<TargetSnapshot>;
    if (!parsed || typeof parsed.pid !== 'number' || typeof parsed.appName !== 'string') {
      return null;
    }
    return {
      platform: parsed.platform === 'win32' ? 'win32' : parsed.platform === 'linux' ? 'linux' : 'darwin',
      pid: parsed.pid,
      appName: parsed.appName,
      bundleOrExeId: String(parsed.bundleOrExeId ?? ''),
      windowId: String(parsed.windowId ?? ''),
      elementRole: String(parsed.elementRole ?? 'Unknown'),
      elementIdentifier: String(parsed.elementIdentifier ?? ''),
      selectionHash: String(parsed.selectionHash ?? ''),
      isSecureField: Boolean(parsed.isSecureField),
      isTerminalApp: Boolean(parsed.isTerminalApp),
      isElevatedUipi: Boolean(parsed.isElevatedUipi),
      isTextEditable: Boolean(parsed.isTextEditable),
      capturedAtMs: typeof parsed.capturedAtMs === 'number' ? parsed.capturedAtMs : Date.now()
    };
  } catch {
    return null;
  }
}

export interface PlatformBridgeOptions {
  platform?: NodeJS.Platform;
  macHelperPath?: string;
  winHelperPath?: string;
  timeoutMs?: number;
}

export class PlatformNativeBridge {
  private readonly platform: NodeJS.Platform;
  private readonly macHelperPath: string;
  private readonly winHelperPath: string;
  private readonly timeoutMs: number;

  constructor(options?: PlatformBridgeOptions) {
    this.platform = options?.platform ?? process.platform;
    this.macHelperPath =
      options?.macHelperPath ?? path.resolve(process.cwd(), 'native/macos-helper/bin/nome-macos-helper');
    this.winHelperPath =
      options?.winHelperPath ?? path.resolve(process.cwd(), 'native/win-helper/NomeWinHelper.ps1');
    this.timeoutMs = options?.timeoutMs ?? 4000;
  }

  private async runHelper(command: string, payload?: string): Promise<string> {
    if (this.platform === 'darwin' && fs.existsSync(this.macHelperPath)) {
      const args = payload !== undefined ? [command, payload] : [command];
      const { stdout } = await execFileAsync(this.macHelperPath, args, { timeout: this.timeoutMs });
      return stdout.trim();
    }
    if (this.platform === 'win32' && fs.existsSync(this.winHelperPath)) {
      const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', this.winHelperPath, command];
      if (payload !== undefined) args.push(payload);
      const { stdout } = await execFileAsync('powershell.exe', args, { timeout: this.timeoutMs });
      return stdout.trim();
    }
    throw new Error(`Native helper unavailable for platform ${this.platform}`);
  }

  public async getPermissions(): Promise<PermissionStatus> {
    try {
      const out = await this.runHelper('permissions');
      const parsed = JSON.parse(out) as Partial<PermissionStatus>;
      return {
        microphone: parsed.microphone ?? 'unknown',
        accessibility: parsed.accessibility ?? (this.platform === 'darwin' ? 'denied' : 'not_applicable'),
        platform: this.platform === 'win32' ? 'win32' : this.platform === 'linux' ? 'linux' : 'darwin'
      };
    } catch {
      return {
        microphone: 'unknown',
        accessibility: this.platform === 'darwin' ? 'denied' : 'not_applicable',
        platform: this.platform === 'win32' ? 'win32' : this.platform === 'linux' ? 'linux' : 'darwin'
      };
    }
  }

  public async listAudioDevices(): Promise<AudioDeviceInfo[]> {
    try {
      const out = await this.runHelper('devices');
      const parsed = JSON.parse(out) as AudioDeviceInfo[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // Fallback safely below
    }
    return [{ id: 'system-default', name: 'System Default Microphone', isDefault: true }];
  }

  public async captureTargetSnapshot(): Promise<TargetSnapshot | null> {
    try {
      const out = await this.runHelper('snapshot');
      return parseTargetSnapshotJson(out);
    } catch {
      return null;
    }
  }

  public async insertPlainText(text: string): Promise<InsertAttemptResult> {
    const safeText = sanitizePlainTextForInsertion(text);
    if (!safeText) {
      return { status: 'failed', detail: 'Nothing to insert after plain-text sanitization.' };
    }
    try {
      const b64 = Buffer.from(safeText, 'utf8').toString('base64');
      const out = await this.runHelper('insert-text', b64);
      const parsed = JSON.parse(out) as { status?: string; detail?: string };
      if (parsed.status === 'inserted') {
        return { status: 'inserted', detail: parsed.detail };
      }
      if (parsed.status === 'ambiguous') {
        return { status: 'ambiguous', detail: parsed.detail };
      }
      return { status: 'failed', detail: parsed.detail ?? 'Helper declined direct insertion.' };
    } catch (err) {
      return {
        status: 'failed',
        detail: err instanceof Error ? err.message : 'Native helper insert call failed.'
      };
    }
  }
}
