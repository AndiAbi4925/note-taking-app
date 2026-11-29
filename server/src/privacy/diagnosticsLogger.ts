import fs from 'node:fs';
import path from 'node:path';
import {
  DIAGNOSTIC_ALLOWED_FIELDS,
  type DiagnosticEvent,
  type SpeechProviderId
} from '../../../shared/types';

const SAFE_TOKEN_RE = /^[A-Za-z0-9_.:-]{1,48}$/;

function sanitizeCodeToken(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (SAFE_TOKEN_RE.test(trimmed) && !trimmed.includes('/') && !trimmed.includes('\\') && !trimmed.includes('@')) {
    return trimmed;
  }
  return fallback;
}

/**
 * Strictly content-free operational diagnostics logger (U23, FX-08).
 * Enforces DIAGNOSTIC_ALLOWED_FIELDS allowlist and safe-token sanitization so
 * transcripts, Memo bodies, dictionary entries, file paths, window titles, and
 * clipboard data can never appear in logs or support exports.
 */
export class DiagnosticsLogger {
  private readonly events: DiagnosticEvent[] = [];
  private readonly maxEvents = 500;
  public readonly remoteUploadEnabled = false;

  constructor(
    private readonly buildVersion: string,
    private readonly logFilePath?: string
  ) {}

  public record(input: {
    sessionLocalId: string;
    eventCategory: DiagnosticEvent['eventCategory'];
    providerType?: SpeechProviderId | 'none';
    onsetMs?: number | null;
    processingMs?: number | null;
    deliveryOutcome: string;
    errorCode?: string | null;
    // Any extra unknown fields passed accidentally at runtime are strictly dropped
    [extra: string]: unknown;
  }): DiagnosticEvent {
    const clean: DiagnosticEvent = {
      timestamp: new Date().toISOString(),
      buildVersion: sanitizeCodeToken(this.buildVersion, '1.0.0'),
      platform: sanitizeCodeToken(process.platform, 'unknown'),
      sessionLocalId: sanitizeCodeToken(input.sessionLocalId, 'ses_redacted'),
      eventCategory: input.eventCategory,
      providerType: input.providerType ?? 'none',
      onsetMs: typeof input.onsetMs === 'number' && Number.isFinite(input.onsetMs) ? Math.round(input.onsetMs) : null,
      processingMs:
        typeof input.processingMs === 'number' && Number.isFinite(input.processingMs)
          ? Math.round(input.processingMs)
          : null,
      deliveryOutcome: sanitizeCodeToken(input.deliveryOutcome, 'unknown_outcome'),
      errorCode: input.errorCode ? sanitizeCodeToken(input.errorCode, 'ERR_REDACTED') : null
    };

    // Double-check strict allowlist projection
    const allowedSet = new Set<string>(DIAGNOSTIC_ALLOWED_FIELDS);
    const projected = Object.fromEntries(
      Object.entries(clean).filter(([k]) => allowedSet.has(k))
    ) as unknown as DiagnosticEvent;

    this.events.push(projected);
    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }

    if (this.logFilePath) {
      fs.mkdirSync(path.dirname(this.logFilePath), { recursive: true });
      fs.appendFileSync(this.logFilePath, JSON.stringify(projected) + '\n', 'utf8');
    }

    return projected;
  }

  public getPreviewBundle(): {
    remoteUploadEnabled: false;
    buildVersion: string;
    eventCount: number;
    events: DiagnosticEvent[];
  } {
    return {
      remoteUploadEnabled: false,
      buildVersion: this.buildVersion,
      eventCount: this.events.length,
      events: [...this.events]
    };
  }
}
