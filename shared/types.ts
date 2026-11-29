export type DictationMode = 'clean' | 'verbatim';
export type DictationLanguage = 'en' | 'id' | 'bilingual';
export type SpeechProviderId = 'local' | 'whisper_http' | 'groq' | 'deepgram' | 'openai';

export type SessionState =
  | 'Idle'
  | 'PreflightCheck'
  | 'Blocked'
  | 'Starting'
  | 'Recording'
  | 'Finishing'
  | 'Processing'
  | 'ValidatingOutput'
  | 'RevalidatingFocus'
  | 'Inserting'
  | 'Delivered'
  | 'PrivateResultCard'
  | 'Cancelled'
  | 'Failed';

export type HudVisualState =
  | 'Ready'
  | 'Listening'
  | 'Silence'
  | 'NearCap'
  | 'Processing'
  | 'Inserted'
  | 'Blocked'
  | 'OfflineOrError';

export type RecoveryReason =
  | 'FocusChanged'
  | 'FactWarning'
  | 'InsertFailed'
  | 'SecureField'
  | 'TerminalBlocked'
  | 'UIPIBlocked'
  | 'NoTarget'
  | 'LowConfidenceOrPartial'
  | 'AmbiguousPaste'
  | 'ManualRetry';

export type StopReason = 'release' | 'hands_free' | 'cap' | 'mic_disconnect' | 'user_esc' | 'short_tap' | 'system_sleep';

export interface TargetSnapshot {
  platform: 'darwin' | 'win32' | 'linux';
  pid: number;
  appName: string;
  bundleOrExeId: string;
  windowId: string;
  elementRole: string;
  elementIdentifier: string;
  selectionHash: string;
  isSecureField: boolean;
  isTerminalApp: boolean;
  isElevatedUipi: boolean;
  isTextEditable: boolean;
  capturedAtMs: number;
}

export interface FactGuardResult {
  safeForAutoInsert: boolean;
  flags: string[];
  details: string[];
}

export interface DictationResult {
  sessionId: string;
  resultId: string;
  rawText: string;
  cleanText: string;
  selectedText: string;
  mode: DictationMode;
  language: DictationLanguage;
  detectedLanguage: string;
  confidence: number;
  safetyFlags: string[];
  safetyDetails: string[];
  deliveryEligibility: 'auto_insert' | 'review_required';
  durationMs: number;
  partial: boolean;
  provider: SpeechProviderId;
}

export interface RecoveryPayload {
  sessionId: string;
  reason: RecoveryReason;
  headline: string;
  explanation: string;
  result?: DictationResult;
  canRetryFromRam: boolean;
  ramExpiresAtMs?: number;
}

export interface Attendee {
  name: string;
  agencyOrPosition: string;
  source: 'manual' | 'dictated';
}

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  dueDate: string;
  done: boolean;
}

export interface LetterheadFields {
  documentNumber: string;
  subject: string;
  letterDate: string; // YYYY-MM-DD validated
  recipient: string;
  openingParagraph: string;
  signatoryName: string;
  signatoryTitle: string;
  signatoryRank: string;
}

export interface MemoDocument {
  id: string;
  type: 'memo' | 'note';
  workspace: string;
  title: string;
  status: 'draft' | 'completed';
  meetingDate: string;
  meetingTime: string;
  meetingEndTime: string;
  location: string;
  leaderName: string;
  notetakerName: string;
  agenda: string;
  attendees: Attendee[];
  actionItems: ActionItem[];
  includeLetter: boolean;
  letter: LetterheadFields | null;
  bodyMarkdown: string;
  filePath?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSummary {
  slug: string;
  name: string;
  description: string;
  bgHex: string;
  mascotFile: string;
  memoCount: number;
  lastUpdatedAt: string | null;
}

export interface DictionaryEntry {
  id: string;
  profileId: string;
  displayTerm: string;
  normalizedKey: string;
  locale: string;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface DictationHistoryItem {
  id: string;
  profileId: string;
  sessionId: string;
  rawText: string;
  deliveredText: string;
  mode: DictationMode;
  language: DictationLanguage;
  status: string;
  deliveryOutcome: string;
  targetApp: string;
  durationMs: number;
  createdAt: string;
}

export interface UsageSummary {
  profileId: string;
  totalSessions: number;
  weeklyMinutesUsed: number;
  weeklyWordsCount: number;
  softCapMinutes: number | null;
  remainingMinutes: number | null;
  budgetReached: boolean;
}

export interface LocalProfile {
  id: string;
  name: string;
  workspaceRoot: string;
  createdAt: string;
}

export interface AppSettings {
  profileId: string;
  workspaceRoot: string;
  onboardingCompleted: boolean;
  launchAtLogin: boolean;
  pushToTalkShortcut: string;
  handsFreeShortcut: string;
  selectedMicId: string;
  language: DictationLanguage;
  primaryLanguage: 'en' | 'id';
  mode: DictationMode;
  provider: SpeechProviderId;
  whisperHttpUrl: string;
  saveHistory: boolean;
  historyRetentionDays: 1 | 30 | 0;
  soundCuesEnabled: boolean;
  softCapMinutes: number | null;
  hasProviderKey: Record<SpeechProviderId, boolean>;
}

/**
 * Strict allowlist for local content-free operational diagnostics (U23).
 * Transcript content, Memo bodies, dictionary terms, window titles, file paths,
 * and clipboard contents are strictly forbidden from this structure.
 */
export const DIAGNOSTIC_ALLOWED_FIELDS = [
  'timestamp',
  'buildVersion',
  'platform',
  'sessionLocalId',
  'eventCategory',
  'providerType',
  'onsetMs',
  'processingMs',
  'deliveryOutcome',
  'errorCode'
] as const;

export interface DiagnosticEvent {
  timestamp: string;
  buildVersion: string;
  platform: string;
  sessionLocalId: string;
  eventCategory: 'session' | 'delivery' | 'provider' | 'storage' | 'permission' | 'migration';
  providerType: SpeechProviderId | 'none';
  onsetMs: number | null;
  processingMs: number | null;
  deliveryOutcome: string;
  errorCode: string | null;
}

export interface AudioDeviceInfo {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface PermissionStatus {
  microphone: 'granted' | 'denied' | 'not_determined' | 'unknown';
  accessibility: 'granted' | 'denied' | 'not_applicable';
  platform: 'darwin' | 'win32' | 'linux';
}
