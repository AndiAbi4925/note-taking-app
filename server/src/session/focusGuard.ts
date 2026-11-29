import type { RecoveryReason, TargetSnapshot } from '../../../shared/types';

const BLOCKED_TERMINAL_APPS = new Set([
  'terminal',
  'com.apple.terminal',
  'iterm',
  'iterm2',
  'com.googlecode.iterm2',
  'warp',
  'dev.warp.warp-stable',
  'alacritty',
  'kitty',
  'wezterm',
  'hyper',
  'powershell',
  'powershell.exe',
  'pwsh',
  'pwsh.exe',
  'cmd',
  'cmd.exe',
  'windowsterminal',
  'windowsterminal.exe'
]);

const SENSITIVE_PASSWORD_MANAGERS = new Set([
  '1password',
  'com.1password.1password',
  'bitwarden',
  'com.bitwarden.desktop',
  'keepassxc',
  'keychain access',
  'com.apple.keychainaccess'
]);

export function isBlockedTerminalTarget(snapshot: TargetSnapshot): boolean {
  if (snapshot.isTerminalApp) return true;
  const app = snapshot.appName.trim().toLowerCase();
  const bundle = snapshot.bundleOrExeId.trim().toLowerCase();
  return BLOCKED_TERMINAL_APPS.has(app) || BLOCKED_TERMINAL_APPS.has(bundle);
}

export function isSensitiveAppTarget(snapshot: TargetSnapshot): boolean {
  const app = snapshot.appName.trim().toLowerCase();
  const bundle = snapshot.bundleOrExeId.trim().toLowerCase();
  return SENSITIVE_PASSWORD_MANAGERS.has(app) || SENSITIVE_PASSWORD_MANAGERS.has(bundle);
}

export interface FocusDecision {
  allowAutoInsert: boolean;
  reason?: RecoveryReason;
  headline?: string;
  explanation?: string;
}

export function evaluatePreflightTarget(snapshot: TargetSnapshot | null): {
  allowRecording: boolean;
  blockReason?: RecoveryReason;
  explanation?: string;
} {
  if (!snapshot) {
    // Recording without an external target is allowed; output routes to the private Result Card (U16)
    return { allowRecording: true };
  }
  if (snapshot.isSecureField || isSensitiveAppTarget(snapshot)) {
    return {
      allowRecording: false,
      blockReason: 'SecureField',
      explanation: 'Secure password field or sensitive credential app detected. Dictation is blocked for your safety.'
    };
  }
  return { allowRecording: true };
}

/**
 * Revalidates the focused target right before committing text insertion (U14, U15, U32).
 * Always fails closed to the private Result Card whenever focus, selection, security, or UIPI changes.
 */
export function revalidateTargetForInsertion(
  locked: TargetSnapshot | null,
  current: TargetSnapshot | null
): FocusDecision {
  if (!locked || !current) {
    return {
      allowAutoInsert: false,
      reason: 'NoTarget',
      headline: 'No active text field detected.',
      explanation: 'Your dictated text is held safely here. Copy it or save it directly to a local Memo.'
    };
  }

  if (current.isSecureField || locked.isSecureField || isSensitiveAppTarget(current)) {
    return {
      allowAutoInsert: false,
      reason: 'SecureField',
      headline: 'Secure field blocked auto-insertion.',
      explanation: 'Nome never pastes into password fields or credential managers. Copy or save safely below.'
    };
  }

  if (current.isElevatedUipi || locked.isElevatedUipi) {
    return {
      allowAutoInsert: false,
      reason: 'UIPIBlocked',
      headline: 'Target app is running as Administrator (UIPI).',
      explanation: 'Windows User Interface Privilege Isolation blocks direct insertion into elevated windows. Copy or save to a local Memo.'
    };
  }

  if (isBlockedTerminalTarget(current) || isBlockedTerminalTarget(locked)) {
    return {
      allowAutoInsert: false,
      reason: 'TerminalBlocked',
      headline: 'Terminal auto-insertion is disabled for safety.',
      explanation: 'To avoid unintended command execution, text for terminal windows is always held in your private Result Card.'
    };
  }

  if (!current.isTextEditable || !locked.isTextEditable) {
    return {
      allowAutoInsert: false,
      reason: 'NoTarget',
      headline: 'Active window is not an editable text field.',
      explanation: 'Copy your text or save it to a local Memo below.'
    };
  }

  const sameApp =
    locked.pid === current.pid &&
    locked.bundleOrExeId === current.bundleOrExeId &&
    locked.windowId === current.windowId;
  const sameElement = locked.elementIdentifier === current.elementIdentifier;
  const sameSelection = locked.selectionHash === current.selectionHash;

  if (!sameApp || !sameElement || !sameSelection) {
    return {
      allowAutoInsert: false,
      reason: 'FocusChanged',
      headline: 'Focus moved while you were speaking. Your text is held safely here.',
      explanation: 'Neither the original app nor the newly focused app was modified. Copy your text or save it to a local Memo.'
    };
  }

  return { allowAutoInsert: true };
}
