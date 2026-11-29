import crypto from 'node:crypto';
import type { DictationHistoryItem, DictationLanguage, DictationMode } from '../../../shared/types';
import { NomeDatabase } from '../storage/database';

export class HistoryRepository {
  constructor(
    private readonly nomeDb: NomeDatabase,
    private readonly profileId: string
  ) {}

  public record(params: {
    sessionId: string;
    rawText: string;
    deliveredText: string;
    mode: DictationMode;
    language: DictationLanguage;
    status: string;
    deliveryOutcome: string;
    targetApp: string;
    durationMs: number;
    saveHistoryEnabled: boolean;
  }): DictationHistoryItem | null {
    // U19: Opt-out toggle prevents persisting any new dictation text
    if (!params.saveHistoryEnabled) {
      return null;
    }

    const item: DictationHistoryItem = {
      id: `his_${crypto.randomBytes(6).toString('hex')}`,
      profileId: this.profileId,
      sessionId: params.sessionId,
      rawText: params.rawText,
      deliveredText: params.deliveredText,
      mode: params.mode,
      language: params.language,
      status: params.status,
      deliveryOutcome: params.deliveryOutcome,
      targetApp: params.targetApp,
      durationMs: Math.max(0, Math.round(params.durationMs)),
      createdAt: new Date().toISOString()
    };

    this.nomeDb.db
      .prepare(
        `INSERT OR REPLACE INTO dictation_history (
          id, profile_id, session_id, raw_text, delivered_text, mode, language,
          status, delivery_outcome, target_app, duration_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        item.id,
        item.profileId,
        item.sessionId,
        item.rawText,
        item.deliveredText,
        item.mode,
        item.language,
        item.status,
        item.deliveryOutcome,
        item.targetApp,
        item.durationMs,
        item.createdAt
      );

    return item;
  }

  public list(query?: string): DictationHistoryItem[] {
    const q = query?.trim().toLowerCase();
    const rows = q
      ? (this.nomeDb.db
          .prepare(
            `SELECT * FROM dictation_history
             WHERE profile_id = ? AND (LOWER(delivered_text) LIKE ? OR LOWER(raw_text) LIKE ? OR LOWER(target_app) LIKE ?)
             ORDER BY created_at DESC`
          )
          .all(this.profileId, `%${q}%`, `%${q}%`, `%${q}%`) as Array<Record<string, unknown>>)
      : (this.nomeDb.db
          .prepare('SELECT * FROM dictation_history WHERE profile_id = ? ORDER BY created_at DESC')
          .all(this.profileId) as Array<Record<string, unknown>>);

    return rows.map((r) => ({
      id: String(r.id),
      profileId: String(r.profile_id),
      sessionId: String(r.session_id),
      rawText: String(r.raw_text),
      deliveredText: String(r.delivered_text),
      mode: r.mode === 'verbatim' ? 'verbatim' : 'clean',
      language: r.language === 'id' ? 'id' : r.language === 'bilingual' ? 'bilingual' : 'en',
      status: String(r.status),
      deliveryOutcome: String(r.delivery_outcome),
      targetApp: String(r.target_app),
      durationMs: Number(r.duration_ms ?? 0),
      createdAt: String(r.created_at)
    }));
  }

  public remove(id: string): boolean {
    const res = this.nomeDb.db
      .prepare('DELETE FROM dictation_history WHERE profile_id = ? AND id = ?')
      .run(this.profileId, id);
    return Number(res.changes ?? 0) > 0;
  }

  public clearAll(): number {
    const res = this.nomeDb.db
      .prepare('DELETE FROM dictation_history WHERE profile_id = ?')
      .run(this.profileId);
    return Number(res.changes ?? 0);
  }

  public pruneOlderThanDays(days: number): number {
    if (days <= 0) return 0;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const res = this.nomeDb.db
      .prepare('DELETE FROM dictation_history WHERE profile_id = ? AND created_at < ?')
      .run(this.profileId, cutoff);
    return Number(res.changes ?? 0);
  }
}
