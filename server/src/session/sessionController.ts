import crypto from 'node:crypto';
import type {
  DictationLanguage,
  DictationMode,
  DictationResult,
  HudVisualState,
  RecoveryPayload,
  SessionState,
  SpeechProviderId,
  StopReason,
  TargetSnapshot
} from '../../../shared/types';
import { evaluatePreflightTarget, revalidateTargetForInsertion } from './focusGuard';
import { RamAudioBuffer } from './ramAudioBuffer';

export const SHORT_TAP_MS = 350;
export const HANDS_FREE_DEBOUNCE_MS = 250;
export const NEAR_CAP_MS = 270_000; // 4m30s warning (U08)
export const MAX_SESSION_MS = 300_000; // 5m00s hard cap (U08)
export const SILENCE_RMS_THRESHOLD = 0.008;

export interface PreflightStatus {
  ok: boolean;
  code?: 'MIC_DENIED' | 'OFFLINE_CLOUD_PROVIDER' | 'MISSING_API_KEY' | 'BUDGET_LIMIT_REACHED';
  message?: string;
}

export interface InsertAttemptResult {
  status: 'inserted' | 'failed' | 'ambiguous';
  detail?: string;
}

export interface SessionDependencies {
  nowFn?: () => number;
  checkPreflight: () => Promise<PreflightStatus>;
  captureTargetSnapshot: () => Promise<TargetSnapshot | null>;
  transcribe: (params: {
    sessionId: string;
    pcm16: Buffer;
    durationMs: number;
    mode: DictationMode;
    language: DictationLanguage;
    stopReason: StopReason;
    partial: boolean;
    isRetry: boolean;
  }) => Promise<DictationResult>;
  insertPlainText: (text: string, snapshot: TargetSnapshot) => Promise<InsertAttemptResult>;
  onStateChange?: (snapshot: SessionControllerSnapshot) => void;
  onDeliveredHistory?: (result: DictationResult, outcome: string, targetApp: string) => void;
}

export interface SessionControllerSnapshot {
  state: SessionState;
  hudState: HudVisualState;
  sessionId: string | null;
  generationId: number;
  elapsedMs: number;
  nearCapRemainingMs: number | null;
  statusMessage: string;
  recovery: RecoveryPayload | null;
  lastDeliveredText: string | null;
  activeMode: DictationMode;
  activeLanguage: DictationLanguage;
  activeProvider: SpeechProviderId;
}

export class SessionController {
  private state: SessionState = 'Idle';
  private hudState: HudVisualState = 'Ready';
  private generationId = 0;
  private activeSessionId: string | null = null;
  private activeTrigger: 'ptt' | 'hands_free' | null = null;
  private pttHeld = false;
  private startedAtMs = 0;
  private lastHandsFreeToggleMs = -10_000;
  private lockedTarget: TargetSnapshot | null = null;
  private statusMessage = 'Ready to dictate';
  private recovery: RecoveryPayload | null = null;
  private lastDeliveredText: string | null = null;
  private nearCapRemainingMs: number | null = null;
  private activeMode: DictationMode = 'clean';
  private activeLanguage: DictationLanguage = 'en';
  private activeProvider: SpeechProviderId = 'local';
  private profileId = 'default';

  private readonly finishedSessions = new Set<string>();
  private readonly deliveredSessions = new Set<string>();
  public readonly ramBuffer: RamAudioBuffer;
  private readonly nowFn: () => number;

  constructor(private readonly deps: SessionDependencies) {
    this.nowFn = deps.nowFn ?? (() => Date.now());
    this.ramBuffer = new RamAudioBuffer({ nowFn: this.nowFn });
  }

  public configure(opts: {
    profileId?: string;
    mode?: DictationMode;
    language?: DictationLanguage;
    provider?: SpeechProviderId;
  }): void {
    if (opts.profileId && opts.profileId !== this.profileId) {
      // Purge RAM audio on profile switch (U22, U28)
      this.ramBuffer.purge();
      this.profileId = opts.profileId;
    }
    if (opts.mode) this.activeMode = opts.mode;
    if (opts.language) this.activeLanguage = opts.language;
    if (opts.provider) this.activeProvider = opts.provider;
  }

  public getSnapshot(): SessionControllerSnapshot {
    const elapsedMs = this.state === 'Recording' ? Math.max(0, this.nowFn() - this.startedAtMs) : 0;
    return {
      state: this.state,
      hudState: this.hudState,
      sessionId: this.activeSessionId,
      generationId: this.generationId,
      elapsedMs,
      nearCapRemainingMs: this.nearCapRemainingMs,
      statusMessage: this.statusMessage,
      recovery: this.recovery,
      lastDeliveredText: this.lastDeliveredText,
      activeMode: this.activeMode,
      activeLanguage: this.activeLanguage,
      activeProvider: this.activeProvider
    };
  }

  private emit(): void {
    this.deps.onStateChange?.(this.getSnapshot());
  }

  public async handlePushToTalkDown(isKeyRepeat = false): Promise<boolean> {
    // U04: Key repeat while holding must never spawn a second session
    if (isKeyRepeat || this.pttHeld) {
      return false;
    }
    this.pttHeld = true;
    return this.startSession('ptt');
  }

  public async handlePushToTalkUp(pcm16: Buffer, peakRms: number): Promise<void> {
    if (!this.pttHeld) return;
    this.pttHeld = false;
    if (this.state !== 'Recording' || this.activeTrigger !== 'ptt') return;

    const elapsed = this.nowFn() - this.startedAtMs;
    // FX-06: Accidental short tap (< 350ms) cancels cleanly without inserting
    if (elapsed < SHORT_TAP_MS) {
      this.cancelSession('short_tap', 'Short tap ignored (<350 ms). Hold shortcut to dictate.');
      return;
    }
    await this.finishSession({ pcm16, durationMs: elapsed, peakRms, stopReason: 'release', partial: false });
  }

  public async handleHandsFreeToggle(pcm16?: Buffer, peakRms?: number): Promise<'started' | 'stopped' | 'debounced' | 'busy'> {
    const now = this.nowFn();
    // U05: Double-presses within 250ms are debounced cleanly
    if (now - this.lastHandsFreeToggleMs < HANDS_FREE_DEBOUNCE_MS) {
      return 'debounced';
    }
    this.lastHandsFreeToggleMs = now;

    if (this.state === 'Recording' && this.activeTrigger === 'hands_free') {
      const elapsed = Math.max(0, now - this.startedAtMs);
      await this.finishSession({
        pcm16: pcm16 ?? Buffer.alloc(0),
        durationMs: elapsed,
        peakRms: peakRms ?? 0.05,
        stopReason: 'hands_free',
        partial: false
      });
      return 'stopped';
    }

    const started = await this.startSession('hands_free');
    return started ? 'started' : 'busy';
  }

  public async tickRecordingTimer(pcm16: Buffer, peakRms: number): Promise<void> {
    if (this.state !== 'Recording') return;
    const elapsed = this.nowFn() - this.startedAtMs;

    if (elapsed >= MAX_SESSION_MS) {
      // U08: Hard auto-stop at 5:00 with single-finish guard
      this.pttHeld = false;
      await this.finishSession({
        pcm16,
        durationMs: MAX_SESSION_MS,
        peakRms,
        stopReason: 'cap',
        partial: false
      });
      return;
    }

    if (elapsed >= NEAR_CAP_MS) {
      this.nearCapRemainingMs = MAX_SESSION_MS - elapsed;
      this.hudState = 'NearCap';
      this.statusMessage = `Approaching 5 min cap (${Math.ceil(this.nearCapRemainingMs / 1000)}s left)`;
      this.emit();
    } else if (peakRms < SILENCE_RMS_THRESHOLD && elapsed > 1200) {
      this.hudState = 'Silence';
      this.statusMessage = 'No speech detected. Check your microphone.';
      this.emit();
    } else if (this.hudState !== 'Listening') {
      this.hudState = 'Listening';
      this.statusMessage = 'Listening...';
      this.emit();
    }
  }

  public async handleMicrophoneDisconnect(partialPcm16: Buffer, peakRms: number): Promise<void> {
    if (this.state !== 'Recording' || !this.activeSessionId) return;
    const sessionId = this.activeSessionId;
    const elapsed = Math.max(0, this.nowFn() - this.startedAtMs);
    this.pttHeld = false;

    if (partialPcm16.length > 0 && peakRms >= SILENCE_RMS_THRESHOLD) {
      const entry = this.ramBuffer.store(sessionId, this.profileId, partialPcm16, elapsed);
      await this.finishSession({
        pcm16: partialPcm16,
        durationMs: elapsed,
        peakRms,
        stopReason: 'mic_disconnect',
        partial: true,
        ramExpiresAtMs: entry.expiresAtMs
      });
    } else {
      this.state = 'Failed';
      this.hudState = 'OfflineOrError';
      this.statusMessage = 'Microphone disconnected. Recording stopped safely.';
      this.recovery = {
        sessionId,
        reason: 'InsertFailed',
        headline: 'Microphone disconnected before speech was captured.',
        explanation: 'Reconnect your microphone or pick another input device in Settings.',
        canRetryFromRam: false
      };
      this.emit();
    }
  }

  public cancelSession(reason: StopReason = 'user_esc', message = 'Dictation cancelled.'): void {
    this.generationId++;
    this.pttHeld = false;
    this.activeSessionId = null;
    this.activeTrigger = null;
    this.lockedTarget = null;
    this.nearCapRemainingMs = null;
    this.ramBuffer.purge();
    this.state = 'Cancelled';
    this.hudState = 'Ready';
    this.statusMessage = message;
    this.recovery = null;
    this.emit();

    // Immediately settle to Idle after emitting cancel
    this.state = 'Idle';
    if (reason === 'short_tap') {
      this.statusMessage = message;
    }
    this.emit();
  }

  public dismissRecovery(): void {
    this.ramBuffer.purge();
    this.recovery = null;
    this.activeSessionId = null;
    this.lockedTarget = null;
    this.state = 'Idle';
    this.hudState = 'Ready';
    this.statusMessage = 'Ready to dictate';
    this.emit();
  }

  public async retryLastSession(): Promise<RecoveryPayload | null> {
    if (!this.recovery || !this.recovery.canRetryFromRam) return null;
    const sessionId = this.recovery.sessionId;
    const cached = this.ramBuffer.get(sessionId, this.profileId);
    if (!cached) {
      this.recovery = {
        ...this.recovery,
        canRetryFromRam: false,
        explanation: 'The 2-minute RAM recovery window expired. Start a new dictation.'
      };
      this.emit();
      return this.recovery;
    }

    const gen = ++this.generationId;
    this.state = 'Processing';
    this.hudState = 'Processing';
    this.statusMessage = 'Retrying transcription from RAM...';
    this.emit();

    try {
      const result = await this.deps.transcribe({
        sessionId,
        pcm16: cached.pcm16,
        durationMs: cached.durationMs,
        mode: this.activeMode,
        language: this.activeLanguage,
        stopReason: 'release',
        partial: false,
        isRetry: true
      });
      if (gen !== this.generationId) return null;

      // Retries always route to PrivateResultCard for explicit review (U16, U17)
      this.ramBuffer.purge();
      this.state = 'PrivateResultCard';
      this.hudState = 'Ready';
      this.statusMessage = 'Retry complete. Review and copy or save to Memo.';
      this.recovery = {
        sessionId,
        reason: 'ManualRetry',
        headline: 'Retry succeeded. Review your text below.',
        explanation: 'Retried transcripts are never auto-pasted. Copy or save directly to a local Memo.',
        result,
        canRetryFromRam: false
      };
      this.deps.onDeliveredHistory?.(result, 'recovery_retry', 'Result Card');
      this.emit();
      return this.recovery;
    } catch {
      if (gen !== this.generationId) return null;
      this.state = 'Failed';
      this.hudState = 'OfflineOrError';
      this.statusMessage = 'Retry failed. Audio remains in RAM until expiry.';
      this.emit();
      return this.recovery;
    }
  }

  private async startSession(trigger: 'ptt' | 'hands_free'): Promise<boolean> {
    // U06: At most one active recording or processing session at a time
    if (
      this.state === 'PreflightCheck' ||
      this.state === 'Starting' ||
      this.state === 'Recording' ||
      this.state === 'Finishing' ||
      this.state === 'Processing' ||
      this.state === 'ValidatingOutput' ||
      this.state === 'RevalidatingFocus' ||
      this.state === 'Inserting'
    ) {
      this.statusMessage = this.state === 'Processing' ? 'Cleaning up previous dictation... Press Esc to cancel.' : 'Dictation already active.';
      this.emit();
      return false;
    }

    const gen = ++this.generationId;
    this.state = 'PreflightCheck';
    this.recovery = null;
    this.nearCapRemainingMs = null;
    this.emit();

    const preflight = await this.deps.checkPreflight();
    if (gen !== this.generationId) return false;
    if (!preflight.ok) {
      this.pttHeld = false;
      this.state = 'Blocked';
      this.hudState = preflight.code === 'OFFLINE_CLOUD_PROVIDER' ? 'OfflineOrError' : 'Blocked';
      this.statusMessage = preflight.message ?? 'Speech engine preflight blocked recording.';
      this.emit();
      return false;
    }

    const snapshot = await this.deps.captureTargetSnapshot();
    if (gen !== this.generationId) return false;
    const targetCheck = evaluatePreflightTarget(snapshot);
    if (!targetCheck.allowRecording) {
      this.pttHeld = false;
      this.state = 'Blocked';
      this.hudState = 'Blocked';
      this.statusMessage = targetCheck.explanation ?? 'Secure field blocked.';
      this.emit();
      return false;
    }

    this.state = 'Starting';
    this.activeSessionId = `ses_${crypto.randomBytes(8).toString('hex')}`;
    this.activeTrigger = trigger;
    this.lockedTarget = snapshot;
    this.startedAtMs = this.nowFn();
    this.state = 'Recording';
    this.hudState = 'Listening';
    this.statusMessage = 'Listening...';
    this.emit();
    return true;
  }

  public async finishSession(params: {
    pcm16: Buffer;
    durationMs: number;
    peakRms: number;
    stopReason: StopReason;
    partial: boolean;
    ramExpiresAtMs?: number;
  }): Promise<void> {
    if (!this.activeSessionId) return;
    const sessionId = this.activeSessionId;

    // U08 / U17: Single finish guard prevents double finalization on duplicate release/cap events
    if (this.finishedSessions.has(sessionId)) {
      return;
    }
    this.finishedSessions.add(sessionId);
    const gen = this.generationId;

    // FX-06: Silent / muted audio closes cleanly without inserting text
    if (params.pcm16.length === 0 || params.peakRms < SILENCE_RMS_THRESHOLD) {
      this.ramBuffer.purge();
      this.activeSessionId = null;
      this.activeTrigger = null;
      this.lockedTarget = null;
      this.nearCapRemainingMs = null;
      this.state = 'Idle';
      this.hudState = 'Silence';
      this.statusMessage = 'No speech detected. Check your microphone.';
      this.emit();
      return;
    }

    // Keep RAM audio bounded for up to 120s in case processing fails
    const ramEntry = this.ramBuffer.store(sessionId, this.profileId, params.pcm16, params.durationMs);
    this.state = 'Finishing';
    this.activeTrigger = null;
    this.nearCapRemainingMs = null;
    this.state = 'Processing';
    this.hudState = 'Processing';
    this.statusMessage = 'Cleaning up text...';
    this.emit();

    let result: DictationResult;
    try {
      result = await this.deps.transcribe({
        sessionId,
        pcm16: params.pcm16,
        durationMs: params.durationMs,
        mode: this.activeMode,
        language: this.activeLanguage,
        stopReason: params.stopReason,
        partial: params.partial,
        isRetry: false
      });
    } catch (err) {
      if (gen !== this.generationId) return;
      this.state = 'Failed';
      this.hudState = 'OfflineOrError';
      this.statusMessage = err instanceof Error ? err.message : 'Transcription failed.';
      this.recovery = {
        sessionId,
        reason: 'InsertFailed',
        headline: 'Could not reach speech engine. Your audio is held in RAM.',
        explanation: 'Retry within 2 minutes or switch to Local Engine in Settings.',
        canRetryFromRam: true,
        ramExpiresAtMs: ramEntry.expiresAtMs
      };
      this.emit();
      return;
    }

    // U06: Reject late callbacks if user cancelled or superseded this session
    if (gen !== this.generationId) {
      this.ramBuffer.purge();
      return;
    }

    this.state = 'ValidatingOutput';
    const finalText = result.selectedText.trim();
    if (!finalText) {
      this.ramBuffer.purge();
      this.state = 'Idle';
      this.hudState = 'Ready';
      this.statusMessage = 'No words transcribed.';
      this.activeSessionId = null;
      this.emit();
      return;
    }

    // U12: Partial, low-confidence, or Fact-Guard flagged results NEVER auto-insert
    if (result.deliveryEligibility === 'review_required' || result.partial || result.confidence < 0.5) {
      const reason = result.safetyFlags.length > 0 ? 'FactWarning' : 'LowConfidenceOrPartial';
      this.ramBuffer.purge();
      this.state = 'PrivateResultCard';
      this.hudState = 'Ready';
      this.statusMessage =
        reason === 'FactWarning'
          ? 'Critical facts changed during cleanup. Review before copying.'
          : 'Partial or low-confidence transcript held for review.';
      this.recovery = {
        sessionId,
        reason,
        headline: this.statusMessage,
        explanation:
          result.safetyDetails.join(' ') ||
          'Toggle between Clean and Verbatim text, then copy or save to a local Memo.',
        result,
        canRetryFromRam: false
      };
      this.deps.onDeliveredHistory?.(result, reason, this.lockedTarget?.appName ?? 'Result Card');
      this.activeSessionId = null;
      this.emit();
      return;
    }

    // U14 / U15 / U32: Revalidate target focus strictly right before commit
    this.state = 'RevalidatingFocus';
    const currentTarget = await this.deps.captureTargetSnapshot();
    if (gen !== this.generationId) {
      this.ramBuffer.purge();
      return;
    }

    const focusDecision = revalidateTargetForInsertion(this.lockedTarget, currentTarget);
    if (!focusDecision.allowAutoInsert || !currentTarget) {
      this.ramBuffer.purge();
      this.state = 'PrivateResultCard';
      this.hudState = 'Ready';
      this.statusMessage = focusDecision.headline ?? 'Held in private Result Card.';
      this.recovery = {
        sessionId,
        reason: focusDecision.reason ?? 'FocusChanged',
        headline: focusDecision.headline ?? 'Focus moved while you were speaking.',
        explanation: focusDecision.explanation ?? 'Copy your text or save directly to a local Memo.',
        result,
        canRetryFromRam: false
      };
      this.deps.onDeliveredHistory?.(result, focusDecision.reason ?? 'FocusChanged', currentTarget?.appName ?? 'None');
      this.activeSessionId = null;
      this.emit();
      return;
    }

    // U17: Deliver-once guard guarantees at most one auto-insert per sessionId
    if (this.deliveredSessions.has(sessionId)) {
      this.ramBuffer.purge();
      return;
    }
    this.deliveredSessions.add(sessionId);

    this.state = 'Inserting';
    const insertOutcome = await this.deps.insertPlainText(finalText, currentTarget);
    if (gen !== this.generationId) {
      this.ramBuffer.purge();
      return;
    }

    // Audio is no longer needed once transcription succeeded and delivery completed/routed
    this.ramBuffer.purge();

    if (insertOutcome.status === 'inserted') {
      this.state = 'Delivered';
      this.hudState = 'Inserted';
      this.lastDeliveredText = finalText;
      this.statusMessage = 'Text inserted';
      this.deps.onDeliveredHistory?.(result, 'inserted', currentTarget.appName);
      this.activeSessionId = null;
      this.lockedTarget = null;
      this.emit();
      this.state = 'Idle';
      return;
    }

    const isAmbiguous = insertOutcome.status === 'ambiguous';
    this.state = 'PrivateResultCard';
    this.hudState = 'Ready';
    this.statusMessage = isAmbiguous
      ? 'Paste status uncertain. Check your target field before pasting again.'
      : 'Direct insertion failed. Copy or save your text safely below.';
    this.recovery = {
      sessionId,
      reason: isAmbiguous ? 'AmbiguousPaste' : 'InsertFailed',
      headline: this.statusMessage,
      explanation: insertOutcome.detail ?? 'Nome did not retry auto-insertion to prevent duplicate text.',
      result,
      canRetryFromRam: false
    };
    this.deps.onDeliveredHistory?.(result, isAmbiguous ? 'ambiguous' : 'insert_failed', currentTarget.appName);
    this.activeSessionId = null;
    this.lockedTarget = null;
    this.emit();
  }
}
