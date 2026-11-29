export const RAM_AUDIO_TTL_MS = 120_000; // 2 minutes strict cap (U22)

export interface RamAudioEntry {
  sessionId: string;
  profileId: string;
  pcm16: Buffer;
  durationMs: number;
  createdAtMs: number;
  expiresAtMs: number;
}

/**
 * Strictly RAM-only recovery audio buffer (U22).
 * Never writes dictation audio to disk. Overwrites memory with zeroes upon purge or expiry.
 */
export class RamAudioBuffer {
  private entry: RamAudioEntry | null = null;
  private readonly nowFn: () => number;
  private readonly ttlMs: number;

  constructor(options?: { nowFn?: () => number; ttlMs?: number }) {
    this.nowFn = options?.nowFn ?? (() => Date.now());
    this.ttlMs = options?.ttlMs ?? RAM_AUDIO_TTL_MS;
  }

  public store(sessionId: string, profileId: string, pcm16: Buffer, durationMs: number): RamAudioEntry {
    this.purge();
    const copy = Buffer.from(pcm16);
    const now = this.nowFn();
    this.entry = {
      sessionId,
      profileId,
      pcm16: copy,
      durationMs,
      createdAtMs: now,
      expiresAtMs: now + this.ttlMs
    };
    return this.entry;
  }

  public get(sessionId: string, profileId: string): RamAudioEntry | null {
    if (!this.entry) return null;
    if (this.nowFn() >= this.entry.expiresAtMs) {
      this.purge();
      return null;
    }
    if (this.entry.sessionId !== sessionId || this.entry.profileId !== profileId) {
      return null;
    }
    return this.entry;
  }

  public hasValid(sessionId: string, profileId: string): boolean {
    return this.get(sessionId, profileId) !== null;
  }

  public purge(): void {
    if (this.entry) {
      this.entry.pcm16.fill(0);
      this.entry = null;
    }
  }
}
