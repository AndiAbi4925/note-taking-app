export interface ShortcutValidationResult {
  valid: boolean;
  normalized: string;
  activeShortcut: string;
  conflictReason?: string;
}

const RESERVED_SHORTCUTS: Record<string, string> = {
  'cmd+space': 'Conflicts with macOS Spotlight search.',
  'command+space': 'Conflicts with macOS Spotlight search.',
  'cmd+tab': 'Conflicts with macOS Application Switcher.',
  'cmd+q': 'Conflicts with Quit Application.',
  'cmd+w': 'Conflicts with Close Window.',
  'cmd+c': 'Conflicts with Copy.',
  'cmd+v': 'Conflicts with Paste.',
  'ctrl+c': 'Conflicts with Copy / Terminal Interrupt.',
  'ctrl+v': 'Conflicts with Paste.',
  'alt+tab': 'Conflicts with Windows Task Switcher.',
  'alt+f4': 'Conflicts with Windows Close Window.',
  'win+l': 'Conflicts with Windows Lock Screen.',
  'ctrl+alt+delete': 'Reserved by Windows Security Attention Sequence.'
};

export function normalizeShortcut(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s*\+\s*/g, '+')
    .replace(/\s+/g, '+');
}

/**
 * Validates a proposed global shortcut against system-reserved bindings (U04).
 * When a conflict is detected, the previously configured activeShortcut is preserved.
 */
export function validateShortcutChange(
  proposed: string,
  previousActive: string,
  otherAssignedShortcut?: string
): ShortcutValidationResult {
  const norm = normalizeShortcut(proposed);
  if (!norm) {
    return {
      valid: false,
      normalized: norm,
      activeShortcut: previousActive,
      conflictReason: 'Shortcut cannot be empty. Your previous shortcut was kept.'
    };
  }

  if (RESERVED_SHORTCUTS[norm]) {
    return {
      valid: false,
      normalized: norm,
      activeShortcut: previousActive,
      conflictReason: `${RESERVED_SHORTCUTS[norm]} Your previous shortcut (${previousActive}) was kept.`
    };
  }

  if (otherAssignedShortcut && normalizeShortcut(otherAssignedShortcut) === norm) {
    return {
      valid: false,
      normalized: norm,
      activeShortcut: previousActive,
      conflictReason: `Shortcut already assigned to another Nome action. Your previous shortcut (${previousActive}) was kept.`
    };
  }

  return {
    valid: true,
    normalized: norm,
    activeShortcut: proposed.trim()
  };
}
