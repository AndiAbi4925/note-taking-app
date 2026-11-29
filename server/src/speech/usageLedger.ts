import type { SpeechProviderId, UsageSummary } from '../../../shared/types';
import { NomeDatabase } from '../storage/database';

/**
 * Idempotent local usage tracker and optional user-set voluntary soft cap for BYO API keys (U26).
 * Nome. Desktop has zero paywall and zero account quota; this ledger helps users optionally
 * monitor their own cloud provider spend while keeping Local / Whisper HTTP unlimited.
 */
export class UsageLedger {
  constructor(private readonly nomeDb: NomeDatabase) {}

  public recordCompletedSession(params: {
    sessionId: string;
    profileId: string;
    provider: SpeechProviderId;
    durationMs: number;
    wordCount: number;
    terminalState: 'delivered' | 'recovery' | 'retry';
  }): boolean {
    const res = this.nomeDb.db
      .prepare(
        `INSERT OR IGNORE INTO usage_ledger (
          session_id, profile_id, provider, duration_ms, word_count, terminal_state, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        params.sessionId,
        params.profileId,
        params.provider,
        Math.max(0, Math.round(params.durationMs)),
        Math.max(0, Math.round(params.wordCount)),
        params.terminalState,
        new Date().toISOString()
      );
    return Number(res.changes ?? 0) > 0;
  }

  public getSummary(profileId: string, softCapMinutes: number | null): UsageSummary {
    const weekAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const totals = this.nomeDb.db
      .prepare('SELECT COUNT(*) AS cnt FROM usage_ledger WHERE profile_id = ?')
      .get(profileId) as { cnt: number };

    const weekly = this.nomeDb.db
      .prepare(
        `SELECT COALESCE(SUM(duration_ms), 0) AS total_ms, COALESCE(SUM(word_count), 0) AS total_words
         FROM usage_ledger
         WHERE profile_id = ? AND created_at >= ?`
      )
      .get(profileId, weekAgoIso) as { total_ms: number; total_words: number };

    const weeklyMinutesUsed = Number((Number(weekly.total_ms) / 60_000).toFixed(2));
    const remainingMinutes =
      softCapMinutes !== null ? Math.max(0, Number((softCapMinutes - weeklyMinutesUsed).toFixed(2))) : null;
    const budgetReached = softCapMinutes !== null && weeklyMinutesUsed >= softCapMinutes;

    return {
      profileId,
      totalSessions: Number(totals.cnt ?? 0),
      weeklyMinutesUsed,
      weeklyWordsCount: Number(weekly.total_words ?? 0),
      softCapMinutes,
      remainingMinutes,
      budgetReached
    };
  }
}
