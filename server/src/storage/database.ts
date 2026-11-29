import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { STARTER_WORKSPACES } from '../../../shared/brand';

export interface MigrationDef {
  version: number;
  name: string;
  up: (db: DatabaseSync) => void;
}

export const SCHEMA_MIGRATIONS: MigrationDef[] = [
  {
    version: 1,
    name: 'initial_core_tables_and_fts5',
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          workspace_root TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS workspaces (
          profile_id TEXT NOT NULL,
          slug TEXT NOT NULL,
          name TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          bg_hex TEXT NOT NULL DEFAULT '#F4F4F3',
          mascot_file TEXT NOT NULL DEFAULT 'brand/mascots/note_bot.svg',
          created_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, slug)
        );

        CREATE TABLE IF NOT EXISTS memo_index (
          id TEXT NOT NULL,
          profile_id TEXT NOT NULL,
          workspace TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'memo',
          file_path TEXT NOT NULL,
          file_mtime INTEGER NOT NULL,
          file_size INTEGER NOT NULL DEFAULT 0,
          title TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          meeting_date TEXT NOT NULL DEFAULT '',
          leader_name TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          attendee_count INTEGER NOT NULL DEFAULT 0,
          body_excerpt TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL,
          PRIMARY KEY (profile_id, id),
          UNIQUE (profile_id, file_path)
        );

        CREATE VIRTUAL TABLE IF NOT EXISTS memo_fts USING fts5(
          profile_id UNINDEXED,
          memo_id UNINDEXED,
          workspace,
          title,
          body,
          agenda,
          action_items
        );

        CREATE TABLE IF NOT EXISTS dictation_history (
          id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          session_id TEXT NOT NULL,
          raw_text TEXT NOT NULL,
          delivered_text TEXT NOT NULL,
          mode TEXT NOT NULL,
          language TEXT NOT NULL,
          status TEXT NOT NULL,
          delivery_outcome TEXT NOT NULL,
          target_app TEXT NOT NULL DEFAULT '',
          duration_ms INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          UNIQUE (profile_id, session_id)
        );

        CREATE TABLE IF NOT EXISTS dictionary_entries (
          id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          display_term TEXT NOT NULL,
          normalized_key TEXT NOT NULL,
          locale TEXT NOT NULL DEFAULT 'multi',
          notes TEXT NOT NULL DEFAULT '',
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          UNIQUE (profile_id, normalized_key)
        );

        CREATE TABLE IF NOT EXISTS usage_ledger (
          session_id TEXT PRIMARY KEY,
          profile_id TEXT NOT NULL,
          provider TEXT NOT NULL,
          duration_ms INTEGER NOT NULL DEFAULT 0,
          word_count INTEGER NOT NULL DEFAULT 0,
          terminal_state TEXT NOT NULL,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
          profile_id TEXT NOT NULL,
          key TEXT NOT NULL,
          value_json TEXT NOT NULL,
          PRIMARY KEY (profile_id, key)
        );
      `);
    }
  },
  {
    version: 2,
    name: 'add_indexes_and_letterhead_flag',
    up: (db) => {
      db.exec(`
        ALTER TABLE memo_index ADD COLUMN include_letter INTEGER NOT NULL DEFAULT 0;
        CREATE INDEX IF NOT EXISTS idx_memo_profile_ws ON memo_index(profile_id, workspace, updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_history_profile_created ON dictation_history(profile_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_usage_profile_created ON usage_ledger(profile_id, created_at DESC);
      `);
    }
  }
];

export class NomeDatabase {
  public readonly db: DatabaseSync;
  public readonly dbPath: string;

  constructor(dbPath: string, customMigrations?: MigrationDef[]) {
    this.dbPath = dbPath;
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    this.runMigrations(customMigrations ?? SCHEMA_MIGRATIONS);
  }

  public getSchemaVersion(): number {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);
    const row = this.db
      .prepare('SELECT COALESCE(MAX(version), 0) AS v FROM schema_migrations')
      .get() as { v: number } | undefined;
    return Number(row?.v ?? 0);
  }

  public runMigrations(migrations: MigrationDef[]): number {
    let current = this.getSchemaVersion();
    const pending = migrations
      .filter((m) => m.version > current)
      .sort((a, b) => a.version - b.version);

    for (const migration of pending) {
      this.db.exec('BEGIN IMMEDIATE');
      try {
        migration.up(this.db);
        this.db
          .prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
          .run(migration.version, migration.name, new Date().toISOString());
        this.db.exec('COMMIT');
        current = migration.version;
      } catch (err) {
        try {
          this.db.exec('ROLLBACK');
        } catch {
          // Ignore rollback error if transaction already closed
        }
        throw err;
      }
    }
    return current;
  }

  public ensureProfile(profileId: string, name: string, workspaceRoot: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT OR IGNORE INTO profiles (id, name, workspace_root, created_at) VALUES (?, ?, ?, ?)'
      )
      .run(profileId, name, workspaceRoot, now);

    const insertWs = this.db.prepare(
      'INSERT OR IGNORE INTO workspaces (profile_id, slug, name, description, bg_hex, mascot_file, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const ws of STARTER_WORKSPACES) {
      insertWs.run(profileId, ws.slug, ws.name, ws.description, ws.bgHex, ws.mascotFile, now);
    }
  }

  public listProfiles(): Array<{ id: string; name: string; workspaceRoot: string; createdAt: string }> {
    const rows = this.db
      .prepare('SELECT id, name, workspace_root, created_at FROM profiles ORDER BY created_at ASC')
      .all() as Array<{ id: string; name: string; workspace_root: string; created_at: string }>;
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      workspaceRoot: r.workspace_root,
      createdAt: r.created_at
    }));
  }

  public close(): void {
    this.db.close();
  }
}
