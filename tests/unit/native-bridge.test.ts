import { describe, expect, it } from 'vitest';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  getOsSettingsDeepLink,
  parseTargetSnapshotJson,
  PlatformNativeBridge,
  sanitizePlainTextForInsertion
} from '../../native/win-helper/platformBridge';
import { revalidateTargetForInsertion } from '../../server/src/session/focusGuard';
import { normalizeAudioDevices, resolveSelectedMicId, rmsToDbfs } from '../../app/src/lib/audioCapture';

describe('Unit 5: Native macOS Swift Helper and Windows UIPI Bridge', () => {
  it('strips CR/LF and control bytes so Enter/submit is never synthesized during cross-app insertion (U13)', () => {
    const dirty = 'Draft this note,\r\ndo not send it yet.\u0007\n';
    const clean = sanitizePlainTextForInsertion(dirty);
    expect(clean).toBe('Draft this note, do not send it yet.');
    expect(clean).not.toContain('\n');
    expect(clean).not.toContain('\r');
  });

  it('parses Windows UIA/UIPI snapshots and fails closed for elevated Admin or password fields (U15, U32)', () => {
    const winUipiJson = JSON.stringify({
      platform: 'win32',
      pid: 7420,
      appName: 'PowerShell',
      bundleOrExeId: 'powershell.exe',
      windowId: 'hwnd-88122',
      elementRole: 'ControlType.Document',
      elementIdentifier: 'ConsoleText',
      selectionHash: 'uia-ConsoleText',
      isSecureField: false,
      isTerminalApp: true,
      isElevatedUipi: true,
      isTextEditable: true,
      capturedAtMs: 1795970000000
    });

    const parsed = parseTargetSnapshotJson(winUipiJson);
    expect(parsed).not.toBeNull();
    expect(parsed!.isElevatedUipi).toBe(true);
    const decision = revalidateTargetForInsertion(parsed, parsed);
    expect(decision.allowAutoInsert).toBe(false);
    expect(decision.reason).toBe('UIPIBlocked');

    const winPwd = parseTargetSnapshotJson(
      JSON.stringify({
        platform: 'win32',
        pid: 4001,
        appName: 'Edge',
        bundleOrExeId: 'msedge.exe',
        windowId: 'hwnd-102',
        elementRole: 'ControlType.Edit',
        elementIdentifier: 'pwd-box',
        selectionHash: 'uia-pwd-box',
        isSecureField: true,
        isTerminalApp: false,
        isElevatedUipi: false,
        isTextEditable: false
      })
    );
    const pwdDecision = revalidateTargetForInsertion(winPwd, winPwd);
    expect(pwdDecision.allowAutoInsert).toBe(false);
    expect(pwdDecision.reason).toBe('SecureField');
  });

  it('executes the compiled native macOS Swift helper binary for permissions, devices, and snapshot (U02, U03, U14)', async () => {
    if (process.platform !== 'darwin') return;
    const bridge = new PlatformNativeBridge({
      platform: 'darwin',
      macHelperPath: path.resolve(__dirname, '../../native/macos-helper/bin/nome-macos-helper')
    });

    const perms = await bridge.getPermissions();
    expect(perms.platform).toBe('darwin');
    expect(['granted', 'denied', 'not_determined', 'unknown']).toContain(perms.microphone);
    expect(['granted', 'denied']).toContain(perms.accessibility);

    const devices = await bridge.listAudioDevices();
    expect(devices.length).toBeGreaterThanOrEqual(1);
    expect(devices[0].name.length).toBeGreaterThan(0);

    const snap = await bridge.captureTargetSnapshot();
    expect(snap).not.toBeNull();
    expect(snap!.platform).toBe('darwin');
    expect(snap!.pid).toBeGreaterThan(0);
  });

  it('builds exact macOS and Windows OS permission settings deep links (U02)', () => {
    expect(getOsSettingsDeepLink('darwin', 'microphone')).toContain('Privacy_Microphone');
    expect(getOsSettingsDeepLink('darwin', 'accessibility')).toContain('Privacy_Accessibility');
    expect(getOsSettingsDeepLink('win32', 'microphone')).toBe('ms-settings:privacy-microphone');
  });

  it('normalizes audio devices with real System Default first and wires macOS TCC prompts in Electron main', () => {
    const normalized = normalizeAudioDevices([
      { id: 'continuity-mic', name: 'Continuity Microphone', isDefault: false },
      { id: 'BuiltInMicrophoneDevice', name: 'MacBook Pro Microphone', isDefault: true },
      { id: 'zoom-audio', name: 'ZoomAudioDevice', isDefault: false }
    ]);

    expect(normalized[0]).toEqual({
      id: 'system-default',
      name: 'System Default (MacBook Pro Microphone)',
      isDefault: true
    });
    expect(normalized[1].id).toBe('BuiltInMicrophoneDevice');
    expect(resolveSelectedMicId('system-default', normalized)).toBe('system-default');
    expect(resolveSelectedMicId('BuiltInMicrophoneDevice', normalized)).toBe('BuiltInMicrophoneDevice');
    expect(resolveSelectedMicId('removed-device-id', normalized)).toBe('system-default');

    expect(rmsToDbfs(0)).toBe(-60);
    expect(rmsToDbfs(0.1)).toBe(-20);

    const mainTs = fs.readFileSync(path.resolve(__dirname, '../../app/electron/main.ts'), 'utf8');
    expect(mainTs).toContain("systemPreferences.askForMediaAccess('microphone')");
    expect(mainTs).toContain("systemPreferences.getMediaAccessStatus('microphone')");
    expect(mainTs).toContain('systemPreferences.isTrustedAccessibilityClient(true)');
    expect(mainTs).toContain('setPermissionRequestHandler');
  });

  it('spawns the native macOS Fn watcher cleanly and wires push-to-talk + floating HUD across Electron and React', async () => {
    const mainTs = fs.readFileSync(path.resolve(__dirname, '../../app/electron/main.ts'), 'utf8');
    expect(mainTs).toContain("spawn(helperPath, ['watch-fn']");
    expect(mainTs).toContain("msg.event === 'fn_hold_start'");
    expect(mainTs).toContain("msg.event === 'fn_hold_end'");
    expect(mainTs).toContain("msg.event === 'handsfree_toggle'");
    expect(mainTs).toContain("msg.event === 'handsfree_lock'");
    expect(mainTs).toContain('nome:fn-watcher-status');
    expect(mainTs).toContain('nome:request-fn-access');
    expect(mainTs).toContain('nome:update-floating-hud');
    expect(mainTs).toContain('win.showInactive()');

    const appTsx = fs.readFileSync(path.resolve(__dirname, '../../app/src/App.tsx'), 'utf8');
    expect(appTsx).toContain("case 'fn_hold_start':");
    expect(appTsx).toContain("case 'fn_hold_end':");
    expect(appTsx).toContain("case 'handsfree_lock':");
    expect(appTsx).toContain("case 'handsfree_toggle':");
    expect(appTsx).toContain("case 'fn_tap':");
    expect(appTsx).toContain('updateFloatingHud');

    if (process.platform !== 'darwin') return;
    const helperPath = path.resolve(__dirname, '../../native/macos-helper/bin/nome-macos-helper');
    const firstLine = await new Promise<string>((resolve, reject) => {
      const child = spawn(helperPath, ['watch-fn'], { stdio: ['ignore', 'pipe', 'pipe'] });
      let buf = '';
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error('watch-fn did not emit watcher_status in time'));
      }, 3000);
      child.stdout.on('data', (chunk: Buffer) => {
        buf += chunk.toString('utf8');
        const nl = buf.indexOf('\n');
        if (nl !== -1) {
          clearTimeout(timer);
          const line = buf.slice(0, nl).trim();
          child.kill('SIGTERM');
          resolve(line);
        }
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    const parsed = JSON.parse(firstLine) as { event?: string; ok?: boolean; reason?: string };
    expect(parsed.event).toBe('watcher_status');
    expect(typeof parsed.ok).toBe('boolean');
    expect(['cgevent_tap_active', 'permission_required']).toContain(parsed.reason);
  });
});
