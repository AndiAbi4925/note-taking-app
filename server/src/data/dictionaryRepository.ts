import crypto from 'node:crypto';
import type { DictionaryEntry } from '../../../shared/types';
import { NomeDatabase } from '../storage/database';

export function normalizeDictionaryKey(term: string): string {
  return term.trim().replace(/\s+/g, ' ').toLowerCase();
}

export class DictionaryRepository {
  constructor(
    private readonly nomeDb: NomeDatabase,
    private readonly profileId: string
  ) {}

  public list(query?: string): DictionaryEntry[] {
    const q = query?.trim().toLowerCase();
    const rows = q
      ? (this.nomeDb.db
          .prepare(
            `SELECT id, profile_id, display_term, normalized_key, locale, notes, active, created_at
             FROM dictionary_entries
             WHERE profile_id = ? AND (LOWER(display_term) LIKE ? OR LOWER(notes) LIKE ?)
             ORDER BY created_at DESC`
          )
          .all(this.profileId, `%${q}%`, `%${q}%`) as Array<Record<string, unknown>>)
      : (this.nomeDb.db
          .prepare(
            `SELECT id, profile_id, display_term, normalized_key, locale, notes, active, created_at
             FROM dictionary_entries
             WHERE profile_id = ?
             ORDER BY created_at DESC`
          )
          .all(this.profileId) as Array<Record<string, unknown>>);

    return rows.map((r) => ({
      id: String(r.id),
      profileId: String(r.profile_id),
      displayTerm: String(r.display_term),
      normalizedKey: String(r.normalized_key),
      locale: String(r.locale),
      notes: String(r.notes),
      active: Number(r.active) === 1,
      createdAt: String(r.created_at)
    }));
  }

  public getActiveTerms(): string[] {
    const rows = this.nomeDb.db
      .prepare('SELECT display_term FROM dictionary_entries WHERE profile_id = ? AND active = 1 ORDER BY created_at ASC')
      .all(this.profileId) as Array<{ display_term: string }>;
    return rows.map((r) => r.display_term);
  }

  public add(displayTerm: string, locale = 'multi', notes = ''): DictionaryEntry {
    const cleanTerm = displayTerm.trim().replace(/\s+/g, ' ');
    if (!cleanTerm) {
      throw new Error('Dictionary term cannot be empty.');
    }
    const normalizedKey = normalizeDictionaryKey(cleanTerm);

    // U18: Reject case-insensitive and whitespace-normalized duplicates clearly
    const existing = this.nomeDb.db
      .prepare('SELECT display_term FROM dictionary_entries WHERE profile_id = ? AND normalized_key = ?')
      .get(this.profileId, normalizedKey) as { display_term: string } | undefined;

    if (existing) {
      throw new Error(
        `DUPLICATE_TERM: "${existing.display_term}" already exists in your Personal Dictionary.`
      );
    }

    const entry: DictionaryEntry = {
      id: `dict_${crypto.randomBytes(6).toString('hex')}`,
      profileId: this.profileId,
      displayTerm: cleanTerm,
      normalizedKey,
      locale: locale.trim() || 'multi',
      notes: notes.trim(),
      active: true,
      createdAt: new Date().toISOString()
    };

    this.nomeDb.db
      .prepare(
        `INSERT INTO dictionary_entries (id, profile_id, display_term, normalized_key, locale, notes, active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .run(
        entry.id,
        entry.profileId,
        entry.displayTerm,
        entry.normalizedKey,
        entry.locale,
        entry.notes,
        entry.createdAt
      );

    return entry;
  }

  public update(id: string, displayTerm: string, notes?: string): DictionaryEntry {
    const cleanTerm = displayTerm.trim().replace(/\s+/g, ' ');
    if (!cleanTerm) throw new Error('Dictionary term cannot be empty.');
    const normalizedKey = normalizeDictionaryKey(cleanTerm);

    const conflict = this.nomeDb.db
      .prepare('SELECT id, display_term FROM dictionary_entries WHERE profile_id = ? AND normalized_key = ? AND id != ?')
      .get(this.profileId, normalizedKey, id) as { id: string; display_term: string } | undefined;
    if (conflict) {
      throw new Error(`DUPLICATE_TERM: "${conflict.display_term}" already exists in your Personal Dictionary.`);
    }

    this.nomeDb.db
      .prepare(
        `UPDATE dictionary_entries
         SET display_term = ?, normalized_key = ?, notes = COALESCE(?, notes)
         WHERE profile_id = ? AND id = ?`
      )
      .run(cleanTerm, normalizedKey, notes ?? null, this.profileId, id);

    const updated = this.list().find((e) => e.id === id);
    if (!updated) throw new Error('Dictionary entry not found.');
    return updated;
  }

  public remove(id: string): boolean {
    const res = this.nomeDb.db
      .prepare('DELETE FROM dictionary_entries WHERE profile_id = ? AND id = ?')
      .run(this.profileId, id);
    return Number(res.changes ?? 0) > 0;
  }

  public clearAll(): number {
    const res = this.nomeDb.db
      .prepare('DELETE FROM dictionary_entries WHERE profile_id = ?')
      .run(this.profileId);
    return Number(res.changes ?? 0);
  }
}
