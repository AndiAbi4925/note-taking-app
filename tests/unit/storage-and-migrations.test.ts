import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NomeDatabase, SCHEMA_MIGRATIONS, type MigrationDef } from '../../server/src/storage/database';
import { MemoRepository } from '../../server/src/storage/memoRepository';
import { isValidIsoDate } from '../../server/src/storage/markdownFormat';
import { deriveMemoTitleFromText } from '../../shared/textUtils';

const tempDirs: string[] = [];

function createTempEnv(): { root: string; dbPath: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-storage-test-'));
  tempDirs.push(root);
  return { root, dbPath: path.join(root, '.nome-meta', 'index.sqlite') };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('Unit 2: Local Markdown User Files, SQLite FTS5 Index, and Migrations', () => {
  it('saves human-readable .md files with YAML frontmatter and survives restarts (N05, U20)', () => {
    const { root, dbPath } = createTempEnv();
    const db1 = new NomeDatabase(dbPath);
    db1.ensureProfile('default', 'Personal', root);
    const repo1 = new MemoRepository(db1, 'default', root);

    const saved = repo1.saveMemo({
      workspace: 'reviews-reports',
      title: 'Quality Assurance Review Q4',
      status: 'completed',
      meetingDate: '2026-11-30',
      leaderName: 'Dr. Ratna Wijaya',
      location: 'Main Boardroom',
      attendees: [{ name: 'Bima Pratama', agencyOrPosition: 'Product Lead', source: 'manual' }],
      actionItems: [{ id: 'act-1', task: 'Send revised deck to Dara', owner: 'Bima', dueDate: '2026-12-04', done: false }],
      bodyMarkdown: 'Approved lab budget is $1,500, not $5,000.'
    });

    expect(saved).not.toBeNull();
    expect(saved!.id).toMatch(/^MTG-\d{4}-001$/);
    expect(saved!.filePath).toBeTruthy();
    expect(fs.existsSync(saved!.filePath!)).toBe(true);
    const diskText = fs.readFileSync(saved!.filePath!, 'utf8');
    expect(diskText).toContain('Quality Assurance Review Q4');
    expect(diskText).toContain('$1,500');
    db1.close();

    // Restart with fresh DB & repository instance
    const db2 = new NomeDatabase(dbPath);
    const repo2 = new MemoRepository(db2, 'default', root);
    const loaded = repo2.getMemo(saved!.id);
    expect(loaded?.title).toBe('Quality Assurance Review Q4');
    expect(loaded?.actionItems).toHaveLength(1);
    const ftsHits = repo2.listMemos({ query: 'revised deck' });
    expect(ftsHits.map((m) => m.id)).toEqual([saved!.id]);
    db2.close();
  });

  it('does not write a file when closing an empty blank draft (U20)', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    const result = repo.saveMemo({
      workspace: 'idea-exploration',
      title: '   ',
      bodyMarkdown: '   '
    });
    expect(result).toBeNull();
    expect(repo.listMemos()).toHaveLength(0);
    const files = fs.readdirSync(path.join(root, 'idea-exploration'));
    expect(files).toHaveLength(0);
    db.close();
  });

  it('re-indexes external user edits to local .md files automatically (D-010)', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    const saved = repo.saveMemo({
      workspace: 'weekly-team-sync',
      title: 'Weekly Sync',
      bodyMarkdown: 'Original body text.'
    })!;

    // Simulate external editor modifying the .md file directly on disk
    const updatedDisk = fs
      .readFileSync(saved.filePath!, 'utf8')
      .replace('Original body text.', 'Externally edited quantum telemetry note.');
    fs.writeFileSync(saved.filePath!, updatedDisk, 'utf8');

    const hits = repo.listMemos({ query: 'quantum' });
    expect(hits).toHaveLength(1);
    expect(hits[0].bodyMarkdown).toContain('quantum telemetry note');
    db.close();
  });

  it('validates Official Letterhead YYYY-MM-DD dates and exports printable HTML (N04)', () => {
    expect(isValidIsoDate('2026-11-30')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('30-11-2026')).toBe(false);

    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    expect(() =>
      repo.saveMemo({
        workspace: 'reviews-reports',
        title: 'Bad Letter Date',
        includeLetter: true,
        letter: {
          documentNumber: '014/QA/2026',
          subject: 'Audit',
          letterDate: '30-11-2026',
          recipient: 'QA Chair',
          openingParagraph: 'Opening.',
          signatoryName: 'Dr. Ratna',
          signatoryTitle: 'Chair',
          signatoryRank: ''
        },
        bodyMarkdown: 'Body.'
      })
    ).toThrow(/YYYY-MM-DD/);

    const valid = repo.saveMemo({
      workspace: 'reviews-reports',
      title: 'Official Review Memo',
      includeLetter: true,
      letter: {
        documentNumber: '014/QA-OPS/2026',
        subject: 'Quality Review Minutes',
        letterDate: '2026-11-30',
        recipient: 'Head of QA',
        openingParagraph: 'Please find the approved review minutes below.',
        signatoryName: 'Dr. Ratna Wijaya',
        signatoryTitle: 'Chair, Quality Committee',
        signatoryRank: 'Senior Fellow'
      },
      bodyMarkdown: 'All quality checks passed.'
    })!;

    const exported = repo.exportMemo(valid.id, 'html');
    expect(fs.existsSync(exported.filePath)).toBe(true);
    expect(exported.content).toContain('014/QA-OPS/2026');
    expect(exported.content).toContain('Dr. Ratna Wijaya');
    db.close();
  });

  it('deletes both local .md file and FTS5 entry atomically (U21)', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    const saved = repo.saveMemo({
      workspace: 'product-plans-design',
      title: 'Delete Target',
      bodyMarkdown: 'UniqueTokenToDelete9911'
    })!;

    expect(repo.listMemos({ query: 'UniqueTokenToDelete9911' })).toHaveLength(1);
    expect(repo.deleteMemo(saved.id)).toBe(true);
    expect(fs.existsSync(saved.filePath!)).toBe(false);
    expect(repo.listMemos({ query: 'UniqueTokenToDelete9911' })).toHaveLength(0);
    db.close();
  });

  it('rolls back failed schema migrations cleanly without corrupting prior data (U27)', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const versionBefore = db.getSchemaVersion();
    expect(versionBefore).toBe(2);

    const brokenMigration: MigrationDef = {
      version: 3,
      name: 'simulated_mid_migration_failure',
      up: (sql) => {
        sql.exec('CREATE TABLE temp_partial_table (id TEXT)');
        throw new Error('Simulated disk error mid-migration');
      }
    };

    expect(() => db.runMigrations([...SCHEMA_MIGRATIONS, brokenMigration])).toThrow(/Simulated disk error/);
    expect(db.getSchemaVersion()).toBe(2);
    const partialExists = db.db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='temp_partial_table'")
      .get();
    expect(partialExists).toBeUndefined();
    db.close();
  });

  it('isolates Memos strictly across local profiles (U28)', () => {
    const { root, dbPath } = createTempEnv();
    const rootA = path.join(root, 'profile-a');
    const rootB = path.join(root, 'profile-b');
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('prof-a', 'Personal', rootA);
    db.ensureProfile('prof-b', 'University', rootB);

    const repoA = new MemoRepository(db, 'prof-a', rootA);
    const repoB = new MemoRepository(db, 'prof-b', rootB);

    repoA.saveMemo({ workspace: 'idea-exploration', title: 'Private A', bodyMarkdown: 'SecretAlpha' });
    repoB.saveMemo({ workspace: 'reviews-reports', title: 'Campus B', bodyMarkdown: 'SecretBeta' });

    expect(repoA.listMemos({ query: 'SecretBeta' })).toHaveLength(0);
    expect(repoB.listMemos({ query: 'SecretAlpha' })).toHaveLength(0);
    expect(repoA.listMemos()).toHaveLength(1);
    expect(repoB.listMemos()).toHaveLength(1);
    db.close();
  });

  it('prevents path traversal on workspace slugs and seeds welcome Memo idempotently', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    const safeDir = repo.resolveWorkspaceDir('../../etc/passwd');
    expect(safeDir.startsWith(path.resolve(root) + path.sep)).toBe(true);

    const firstSeed = repo.seedStarterMemoIfEmpty();
    const secondSeed = repo.seedStarterMemoIfEmpty();
    expect(firstSeed).not.toBeNull();
    expect(secondSeed).toBeNull();
    expect(repo.listMemos()).toHaveLength(1);
    db.close();
  });

  it('preserves canonical starter Workspace order and trims dictated Memo titles on word boundaries', () => {
    const { root, dbPath } = createTempEnv();
    const db = new NomeDatabase(dbPath);
    db.ensureProfile('default', 'Personal', root);
    const repo = new MemoRepository(db, 'default', root);

    const slugs = repo.listWorkspaces().map((w) => w.slug);
    expect(slugs).toEqual([
      'weekly-team-sync',
      'product-plans-design',
      'reviews-reports',
      'idea-exploration'
    ]);

    expect(
      deriveMemoTitleFromText(
        'Please send the revised deck to Dara on Friday at 3 PM. Approved budget is $1,500.'
      )
    ).toBe('Please send the revised deck to Dara on Friday at 3 PM');

    expect(
      deriveMemoTitleFromText(
        'Please send the revised deck to Dara on Friday afternoon before the quarterly review',
        48
      )
    ).toBe('Please send the revised deck to Dara on Friday');

    expect(deriveMemoTitleFromText('   ')).toBe('Voice Dictation Memo');

    // Regression: blank draft UI passes id: "" on first save; repository must generate a real Doc ID
    const fromEmptyId = repo.saveMemo({
      id: '',
      workspace: 'weekly-team-sync',
      title: 'Draft With Empty String Id',
      bodyMarkdown: 'Real content'
    });
    expect(fromEmptyId).not.toBeNull();
    expect(fromEmptyId!.id).toMatch(/^MMO-\d{4}-\d{3}$/);
    expect(fs.existsSync(fromEmptyId!.filePath!)).toBe(true);
    db.close();
  });
});
