import fs from 'node:fs';
import path from 'node:path';
import type { MemoDocument, WorkspaceSummary } from '../../../shared/types';
import { STARTER_WORKSPACES } from '../../../shared/brand';
import { NomeDatabase } from './database';
import {
  exportMemoToPrintableHtml,
  parseMemoMarkdown,
  serializeMemoMarkdown,
  slugify,
  validateLetterhead,
  writeFileAtomic
} from './markdownFormat';

export interface SaveMemoInput {
  id?: string;
  type?: 'memo' | 'note';
  workspace: string;
  title: string;
  status?: 'draft' | 'completed';
  meetingDate?: string;
  meetingTime?: string;
  meetingEndTime?: string;
  location?: string;
  leaderName?: string;
  notetakerName?: string;
  agenda?: string;
  attendees?: MemoDocument['attendees'];
  actionItems?: MemoDocument['actionItems'];
  includeLetter?: boolean;
  letter?: MemoDocument['letter'];
  bodyMarkdown: string;
}

export class MemoRepository {
  constructor(
    private readonly nomeDb: NomeDatabase,
    private readonly profileId: string,
    private readonly workspaceRoot: string
  ) {
    this.ensureWorkspaceDirectories();
  }

  public seedStarterMemoIfEmpty(): MemoDocument | null {
    if (this.listMemos().length > 0) return null;
    return this.saveMemo({
      workspace: 'reviews-reports',
      title: 'Welcome to Nome. Local Memos',
      status: 'completed',
      meetingDate: new Date().toISOString().slice(0, 10),
      meetingTime: '09:00',
      meetingEndTime: '09:30',
      location: 'Local Workspace',
      leaderName: 'You',
      notetakerName: 'Nome. Desktop',
      agenda: 'Quick walkthrough of local Markdown Memos and voice dictation',
      attendees: [{ name: 'You', agencyOrPosition: 'Workspace Owner', source: 'manual' }],
      actionItems: [
        {
          id: 'act-welcome-1',
          task: 'Try Dictate into Memo using the button in the editor toolbar',
          owner: 'You',
          dueDate: new Date().toISOString().slice(0, 10),
          done: false
        },
        {
          id: 'act-welcome-2',
          task: 'Inspect this plain .md file directly in your local Nome folder',
          owner: 'You',
          dueDate: new Date().toISOString().slice(0, 10),
          done: false
        }
      ],
      includeLetter: false,
      letter: null,
      bodyMarkdown:
        'Every Memo and Note you create in Nome is saved directly as a standard Markdown (.md) file with YAML frontmatter in your chosen local folder.\n\nNo account is required, nothing is uploaded without your explicit choice, and your files remain readable in any text editor forever.'
    });
  }

  public getWorkspaceRoot(): string {
    return this.workspaceRoot;
  }

  public ensureWorkspaceDirectories(): void {
    fs.mkdirSync(this.workspaceRoot, { recursive: true });
    fs.mkdirSync(path.join(this.workspaceRoot, 'exports'), { recursive: true });
    const rows = this.nomeDb.db
      .prepare('SELECT slug FROM workspaces WHERE profile_id = ?')
      .all(this.profileId) as Array<{ slug: string }>;
    for (const row of rows) {
      fs.mkdirSync(this.resolveWorkspaceDir(row.slug), { recursive: true });
    }
  }

  public resolveWorkspaceDir(workspaceSlug: string): string {
    const safeSlug = slugify(workspaceSlug, 'idea-exploration');
    const resolved = path.resolve(this.workspaceRoot, safeSlug);
    const rootResolved = path.resolve(this.workspaceRoot);
    if (!resolved.startsWith(rootResolved + path.sep) && resolved !== rootResolved) {
      throw new Error('Invalid workspace path outside user data directory.');
    }
    return resolved;
  }

  public createWorkspace(name: string, description = '', bgHex = '#F4F4F3'): WorkspaceSummary {
    const slug = slugify(name, 'workspace');
    const now = new Date().toISOString();
    this.nomeDb.db
      .prepare(
        `INSERT OR IGNORE INTO workspaces (profile_id, slug, name, description, bg_hex, mascot_file, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(this.profileId, slug, name.trim() || slug, description.trim(), bgHex, 'brand/mascots/note_bot.svg', now);
    fs.mkdirSync(this.resolveWorkspaceDir(slug), { recursive: true });
    const summaries = this.listWorkspaces();
    const found = summaries.find((w) => w.slug === slug);
    if (!found) {
      throw new Error(`Failed to initialize workspace ${slug}`);
    }
    return found;
  }

  public listWorkspaces(): WorkspaceSummary[] {
    this.syncFromDisk();
    const rows = this.nomeDb.db
      .prepare(
        `SELECT w.slug, w.name, w.description, w.bg_hex, w.mascot_file,
                COUNT(m.id) AS memo_count, MAX(m.updated_at) AS last_updated
         FROM workspaces w
         LEFT JOIN memo_index m ON m.profile_id = w.profile_id AND m.workspace = w.slug
         WHERE w.profile_id = ?
         GROUP BY w.rowid, w.slug, w.name, w.description, w.bg_hex, w.mascot_file
         ORDER BY w.rowid ASC`
      )
      .all(this.profileId) as Array<{
      slug: string;
      name: string;
      description: string;
      bg_hex: string;
      mascot_file: string;
      memo_count: number;
      last_updated: string | null;
    }>;

    return rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      description: r.description,
      bgHex: r.bg_hex,
      mascotFile: r.mascot_file,
      memoCount: Number(r.memo_count ?? 0),
      lastUpdatedAt: r.last_updated ?? null
    }));
  }

  public generateDocId(type: 'memo' | 'note', workspace: string): string {
    const year = new Date().getFullYear();
    const prefix = type === 'note' ? 'NTE' : workspace === 'reviews-reports' ? 'MTG' : 'MMO';
    const existing = this.nomeDb.db
      .prepare('SELECT id FROM memo_index WHERE profile_id = ? AND id LIKE ?')
      .all(this.profileId, `${prefix}-${year}-%`) as Array<{ id: string }>;

    let maxSeq = 0;
    for (const row of existing) {
      const m = row.id.match(/-(\d+)$/);
      if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
    }
    return `${prefix}-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
  }

  public saveMemo(input: SaveMemoInput): MemoDocument | null {
    const normalizedInputId = typeof input.id === 'string' && input.id.trim().length > 0 ? input.id.trim() : undefined;
    const trimmedTitle = input.title.trim();
    const trimmedBody = input.bodyMarkdown.trim();
    const hasActions = Boolean(input.actionItems && input.actionItems.length > 0);
    // U20: Closing an empty blank draft does not create a file on disk
    if (!normalizedInputId && !trimmedTitle && !trimmedBody && !hasActions) {
      return null;
    }

    const includeLetter = Boolean(input.includeLetter);
    const letterErrors = validateLetterhead(input.letter ?? null, includeLetter);
    if (letterErrors.length > 0) {
      throw new Error(letterErrors.join(' '));
    }

    const workspace = slugify(input.workspace, STARTER_WORKSPACES[0].slug);
    const wsDir = this.resolveWorkspaceDir(workspace);
    fs.mkdirSync(wsDir, { recursive: true });

    const existing = normalizedInputId ? this.getMemo(normalizedInputId) : null;
    const now = new Date().toISOString();
    const type = input.type ?? existing?.type ?? 'memo';
    const id = existing?.id ?? normalizedInputId ?? this.generateDocId(type, workspace);
    const title = trimmedTitle || `Untitled ${type === 'note' ? 'Note' : 'Memo'}`;

    const fileName = `${slugify(id, id).toUpperCase()}-${slugify(title, 'memo')}.md`;
    const targetPath = path.join(wsDir, fileName);

    // If renamed or moved across workspaces, remove old file cleanly after atomic write
    const previousPath = existing?.filePath && existing.filePath !== targetPath ? existing.filePath : null;

    const doc: MemoDocument = {
      id,
      type,
      workspace,
      title,
      status: input.status ?? existing?.status ?? 'draft',
      meetingDate: input.meetingDate ?? existing?.meetingDate ?? now.slice(0, 10),
      meetingTime: input.meetingTime ?? existing?.meetingTime ?? '',
      meetingEndTime: input.meetingEndTime ?? existing?.meetingEndTime ?? '',
      location: input.location ?? existing?.location ?? '',
      leaderName: input.leaderName ?? existing?.leaderName ?? '',
      notetakerName: input.notetakerName ?? existing?.notetakerName ?? '',
      agenda: input.agenda ?? existing?.agenda ?? '',
      attendees: input.attendees ?? existing?.attendees ?? [],
      actionItems: input.actionItems ?? existing?.actionItems ?? [],
      includeLetter,
      letter: includeLetter ? (input.letter ?? existing?.letter ?? null) : null,
      bodyMarkdown: input.bodyMarkdown,
      filePath: targetPath,
      version: (existing?.version ?? 0) + 1,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };

    const markdown = serializeMemoMarkdown(doc);
    writeFileAtomic(targetPath, markdown);
    if (previousPath && fs.existsSync(previousPath)) {
      fs.unlinkSync(previousPath);
    }

    this.indexDocument(doc, targetPath);
    return doc;
  }

  public getMemo(id: string): MemoDocument | null {
    const row = this.nomeDb.db
      .prepare('SELECT file_path, workspace FROM memo_index WHERE profile_id = ? AND id = ?')
      .get(this.profileId, id) as { file_path: string; workspace: string } | undefined;

    if (!row || !fs.existsSync(row.file_path)) {
      return null;
    }
    const raw = fs.readFileSync(row.file_path, 'utf8');
    return parseMemoMarkdown(raw, row.workspace, row.file_path);
  }

  public listMemos(filters?: { workspace?: string; status?: string; query?: string }): MemoDocument[] {
    this.syncFromDisk();

    const query = filters?.query?.trim();
    let rows: Array<{ id: string; file_path: string; workspace: string }>;

    if (query) {
      const ftsQuery = query
        .replace(/["'*]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => `"${t}"*`)
        .join(' AND ');

      if (!ftsQuery) {
        rows = [];
      } else {
        const clauses = ['m.profile_id = ?', 'memo_fts MATCH ?'];
        const params: Array<string> = [this.profileId, ftsQuery];
        if (filters?.workspace) {
          clauses.push('m.workspace = ?');
          params.push(filters.workspace);
        }
        if (filters?.status && filters.status !== 'all') {
          clauses.push('m.status = ?');
          params.push(filters.status);
        }
        rows = this.nomeDb.db
          .prepare(
            `SELECT m.id, m.file_path, m.workspace
             FROM memo_fts
             JOIN memo_index m ON m.profile_id = memo_fts.profile_id AND m.id = memo_fts.memo_id
             WHERE ${clauses.join(' AND ')}
             ORDER BY m.updated_at DESC`
          )
          .all(...params) as Array<{ id: string; file_path: string; workspace: string }>;
      }
    } else {
      const clauses = ['profile_id = ?'];
      const params: Array<string> = [this.profileId];
      if (filters?.workspace) {
        clauses.push('workspace = ?');
        params.push(filters.workspace);
      }
      if (filters?.status && filters.status !== 'all') {
        clauses.push('status = ?');
        params.push(filters.status);
      }
      rows = this.nomeDb.db
        .prepare(
          `SELECT id, file_path, workspace
           FROM memo_index
           WHERE ${clauses.join(' AND ')}
           ORDER BY updated_at DESC`
        )
        .all(...params) as Array<{ id: string; file_path: string; workspace: string }>;
    }

    const docs: MemoDocument[] = [];
    for (const r of rows) {
      if (fs.existsSync(r.file_path)) {
        const raw = fs.readFileSync(r.file_path, 'utf8');
        docs.push(parseMemoMarkdown(raw, r.workspace, r.file_path));
      }
    }
    return docs;
  }

  public deleteMemo(id: string): boolean {
    const row = this.nomeDb.db
      .prepare('SELECT file_path FROM memo_index WHERE profile_id = ? AND id = ?')
      .get(this.profileId, id) as { file_path: string } | undefined;

    if (!row) return false;
    if (fs.existsSync(row.file_path)) {
      fs.unlinkSync(row.file_path);
    }
    this.nomeDb.db.exec('BEGIN IMMEDIATE');
    try {
      this.nomeDb.db
        .prepare('DELETE FROM memo_index WHERE profile_id = ? AND id = ?')
        .run(this.profileId, id);
      this.nomeDb.db
        .prepare('DELETE FROM memo_fts WHERE profile_id = ? AND memo_id = ?')
        .run(this.profileId, id);
      this.nomeDb.db.exec('COMMIT');
    } catch (err) {
      this.nomeDb.db.exec('ROLLBACK');
      throw err;
    }
    return true;
  }

  public deleteAllMemos(): number {
    const rows = this.nomeDb.db
      .prepare('SELECT id, file_path FROM memo_index WHERE profile_id = ?')
      .all(this.profileId) as Array<{ id: string; file_path: string }>;

    for (const r of rows) {
      if (fs.existsSync(r.file_path)) {
        fs.unlinkSync(r.file_path);
      }
    }
    this.nomeDb.db.exec('BEGIN IMMEDIATE');
    try {
      this.nomeDb.db.prepare('DELETE FROM memo_index WHERE profile_id = ?').run(this.profileId);
      this.nomeDb.db.prepare('DELETE FROM memo_fts WHERE profile_id = ?').run(this.profileId);
      this.nomeDb.db.exec('COMMIT');
    } catch (err) {
      this.nomeDb.db.exec('ROLLBACK');
      throw err;
    }
    return rows.length;
  }

  public exportMemo(id: string, format: 'md' | 'html'): { filePath: string; content: string } {
    const memo = this.getMemo(id);
    if (!memo) {
      throw new Error(`Memo ${id} not found.`);
    }
    const content = format === 'html' ? exportMemoToPrintableHtml(memo) : serializeMemoMarkdown(memo);
    const outDir = path.join(this.workspaceRoot, 'exports');
    const outPath = path.join(outDir, `${slugify(memo.id, memo.id).toUpperCase()}-${slugify(memo.title)}.${format}`);
    writeFileAtomic(outPath, content);
    return { filePath: outPath, content };
  }

  /**
   * Synchronizes external user edits or additions of .md files inside workspace directories
   * using file mtime and size checks (D-010).
   */
  public syncFromDisk(): { indexed: number; removed: number } {
    const existingRows = this.nomeDb.db
      .prepare('SELECT id, file_path, file_mtime, file_size FROM memo_index WHERE profile_id = ?')
      .all(this.profileId) as Array<{ id: string; file_path: string; file_mtime: number; file_size: number }>;

    const byPath = new Map(existingRows.map((r) => [r.file_path, r]));
    const seenPaths = new Set<string>();
    let indexed = 0;
    let removed = 0;

    const wsRows = this.nomeDb.db
      .prepare('SELECT slug FROM workspaces WHERE profile_id = ?')
      .all(this.profileId) as Array<{ slug: string }>;

    for (const ws of wsRows) {
      const dir = this.resolveWorkspaceDir(ws.slug);
      if (!fs.existsSync(dir)) continue;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name.startsWith('.')) continue;
        const fullPath = path.join(dir, entry.name);
        seenPaths.add(fullPath);
        const stat = fs.statSync(fullPath);
        const mtime = Math.floor(stat.mtimeMs);
        const prev = byPath.get(fullPath);
        if (!prev || prev.file_mtime !== mtime || prev.file_size !== stat.size) {
          const raw = fs.readFileSync(fullPath, 'utf8');
          const doc = parseMemoMarkdown(raw, ws.slug, fullPath);
          this.indexDocument(doc, fullPath);
          indexed++;
        }
      }
    }

    for (const row of existingRows) {
      if (!seenPaths.has(row.file_path)) {
        this.nomeDb.db
          .prepare('DELETE FROM memo_index WHERE profile_id = ? AND id = ?')
          .run(this.profileId, row.id);
        this.nomeDb.db
          .prepare('DELETE FROM memo_fts WHERE profile_id = ? AND memo_id = ?')
          .run(this.profileId, row.id);
        removed++;
      }
    }

    return { indexed, removed };
  }

  private indexDocument(doc: MemoDocument, filePath: string): void {
    const stat = fs.statSync(filePath);
    const mtime = Math.floor(stat.mtimeMs);
    const excerpt = doc.bodyMarkdown.replace(/\s+/g, ' ').trim().slice(0, 220);
    const actionText = doc.actionItems.map((a) => `${a.task} ${a.owner}`).join(' ');

    this.nomeDb.db.exec('BEGIN IMMEDIATE');
    try {
      this.nomeDb.db
        .prepare(
          `INSERT INTO memo_index (
            id, profile_id, workspace, type, file_path, file_mtime, file_size,
            title, status, meeting_date, leader_name, location, attendee_count,
            body_excerpt, updated_at, include_letter
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(profile_id, id) DO UPDATE SET
            workspace = excluded.workspace,
            type = excluded.type,
            file_path = excluded.file_path,
            file_mtime = excluded.file_mtime,
            file_size = excluded.file_size,
            title = excluded.title,
            status = excluded.status,
            meeting_date = excluded.meeting_date,
            leader_name = excluded.leader_name,
            location = excluded.location,
            attendee_count = excluded.attendee_count,
            body_excerpt = excluded.body_excerpt,
            updated_at = excluded.updated_at,
            include_letter = excluded.include_letter`
        )
        .run(
          doc.id,
          this.profileId,
          doc.workspace,
          doc.type,
          filePath,
          mtime,
          stat.size,
          doc.title,
          doc.status,
          doc.meetingDate,
          doc.leaderName,
          doc.location,
          doc.attendees.length,
          excerpt,
          doc.updatedAt,
          doc.includeLetter ? 1 : 0
        );

      this.nomeDb.db
        .prepare('DELETE FROM memo_fts WHERE profile_id = ? AND memo_id = ?')
        .run(this.profileId, doc.id);
      this.nomeDb.db
        .prepare(
          'INSERT INTO memo_fts (profile_id, memo_id, workspace, title, body, agenda, action_items) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(this.profileId, doc.id, doc.workspace, doc.title, doc.bodyMarkdown, doc.agenda, actionText);
      this.nomeDb.db.exec('COMMIT');
    } catch (err) {
      this.nomeDb.db.exec('ROLLBACK');
      throw err;
    }
  }
}
