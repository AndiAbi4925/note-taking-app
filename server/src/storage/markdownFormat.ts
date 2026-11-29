import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { ActionItem, Attendee, LetterheadFields, MemoDocument } from '../../../shared/types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateLetterhead(letter: LetterheadFields | null, includeLetter: boolean): string[] {
  if (!includeLetter) return [];
  const errors: string[] = [];
  if (!letter) {
    return ['Official Letterhead fields are required when Include Official Letterhead is enabled.'];
  }
  if (!letter.documentNumber.trim()) errors.push('Document Number is required for Official Letterhead.');
  if (!letter.subject.trim()) errors.push('Subject is required for Official Letterhead.');
  if (!isValidIsoDate(letter.letterDate)) {
    errors.push('Letter Date must use valid YYYY-MM-DD format.');
  }
  if (!letter.signatoryName.trim()) errors.push('Signatory Name is required for Official Letterhead.');
  return errors;
}

export function slugify(input: string, fallback = 'untitled'): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function serializeMemoMarkdown(memo: MemoDocument): string {
  const meta = {
    id: memo.id,
    type: memo.type,
    workspace: memo.workspace,
    title: memo.title,
    status: memo.status,
    meeting_date: memo.meetingDate,
    meeting_time: memo.meetingTime,
    meeting_end_time: memo.meetingEndTime,
    location: memo.location,
    leader_name: memo.leaderName,
    notetaker_name: memo.notetakerName,
    agenda: memo.agenda,
    attendees: memo.attendees,
    action_items: memo.actionItems,
    include_letter: memo.includeLetter,
    letter: memo.includeLetter ? memo.letter : null,
    version: memo.version,
    created_at: memo.createdAt,
    updated_at: memo.updatedAt
  };

  // Valid YAML 1.2 is a strict superset of formatted key-value + JSON values, guaranteeing
  // zero ambiguity across quotes, colons, multiline strings, and nested arrays/objects.
  const lines: string[] = ['---'];
  for (const [k, v] of Object.entries(meta)) {
    lines.push(`${k}: ${JSON.stringify(v)}`);
  }
  lines.push('---', '');

  const body = memo.bodyMarkdown.trimEnd();
  if (body.length > 0) {
    lines.push(body, '');
  }

  return lines.join('\n');
}

export function parseMemoMarkdown(raw: string, fallbackWorkspace: string, filePath?: string): MemoDocument {
  const now = new Date().toISOString();
  let frontmatterBlock = '';
  let bodyMarkdown = raw;

  if (raw.startsWith('---\n') || raw.startsWith('---\r\n')) {
    const endIdx = raw.indexOf('\n---', 3);
    if (endIdx !== -1) {
      frontmatterBlock = raw.slice(4, endIdx).trim();
      bodyMarkdown = raw.slice(endIdx + 4).replace(/^\r?\n/, '').trimEnd();
    }
  }

  const parsed: Record<string, unknown> = {};
  for (const line of frontmatterBlock.split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim();
    const valStr = line.slice(colonIdx + 1).trim();
    if (!key) continue;
    try {
      parsed[key] = JSON.parse(valStr);
    } catch {
      parsed[key] = valStr.replace(/^["']|["']$/g, '');
    }
  }

  const baseName = filePath ? path.basename(filePath, '.md') : 'MMO-2026-000';
  const id = typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id : baseName.slice(0, 12);
  const title =
    typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title
      : extractHeadingTitle(bodyMarkdown) || baseName;

  const attendees = Array.isArray(parsed.attendees) ? (parsed.attendees as Attendee[]) : [];
  const actionItems = Array.isArray(parsed.action_items) ? (parsed.action_items as ActionItem[]) : [];
  const includeLetter = Boolean(parsed.include_letter);
  const letter = includeLetter && parsed.letter && typeof parsed.letter === 'object'
    ? (parsed.letter as LetterheadFields)
    : null;

  return {
    id,
    type: parsed.type === 'note' ? 'note' : 'memo',
    workspace: typeof parsed.workspace === 'string' && parsed.workspace ? parsed.workspace : fallbackWorkspace,
    title,
    status: parsed.status === 'completed' ? 'completed' : 'draft',
    meetingDate: typeof parsed.meeting_date === 'string' ? parsed.meeting_date : '',
    meetingTime: typeof parsed.meeting_time === 'string' ? parsed.meeting_time : '',
    meetingEndTime: typeof parsed.meeting_end_time === 'string' ? parsed.meeting_end_time : '',
    location: typeof parsed.location === 'string' ? parsed.location : '',
    leaderName: typeof parsed.leader_name === 'string' ? parsed.leader_name : '',
    notetakerName: typeof parsed.notetaker_name === 'string' ? parsed.notetaker_name : '',
    agenda: typeof parsed.agenda === 'string' ? parsed.agenda : '',
    attendees,
    actionItems,
    includeLetter,
    letter,
    bodyMarkdown,
    filePath,
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    createdAt: typeof parsed.created_at === 'string' ? parsed.created_at : now,
    updatedAt: typeof parsed.updated_at === 'string' ? parsed.updated_at : now
  };
}

function extractHeadingTitle(markdown: string): string | null {
  const m = markdown.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : null;
}

export function writeFileAtomic(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(dir, `.${path.basename(targetPath)}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, targetPath);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportMemoToPrintableHtml(memo: MemoDocument): string {
  const letterBlock = memo.includeLetter && memo.letter
    ? `<section class="letterhead">
  <div class="lh-meta">
    <div><strong>Document No.:</strong> ${escapeHtml(memo.letter.documentNumber)}</div>
    <div><strong>Date:</strong> ${escapeHtml(memo.letter.letterDate)}</div>
    <div><strong>Subject:</strong> ${escapeHtml(memo.letter.subject)}</div>
    <div><strong>Recipient:</strong> ${escapeHtml(memo.letter.recipient)}</div>
  </div>
  ${memo.letter.openingParagraph ? `<p class="lh-opening">${escapeHtml(memo.letter.openingParagraph)}</p>` : ''}
</section>`
    : '';

  const signatoryBlock = memo.includeLetter && memo.letter
    ? `<footer class="signatory">
  <p><strong>${escapeHtml(memo.letter.signatoryTitle)}</strong></p>
  <div class="sig-space"></div>
  <p><strong>${escapeHtml(memo.letter.signatoryName)}</strong></p>
  ${memo.letter.signatoryRank ? `<p>${escapeHtml(memo.letter.signatoryRank)}</p>` : ''}
</footer>`
    : '';

  const actionRows = memo.actionItems.length
    ? `<section class="actions">
  <h2>Action Items</h2>
  <ul>
    ${memo.actionItems
      .map(
        (item) =>
          `<li>[${item.done ? 'x' : ' '}] ${escapeHtml(item.task)} (Owner: ${escapeHtml(item.owner || 'Unassigned')}${item.dueDate ? `, Due: ${escapeHtml(item.dueDate)}` : ''})</li>`
      )
      .join('\n    ')}
  </ul>
</section>`
    : '';

  const bodyParagraphs = memo.bodyMarkdown
    .split(/\n{2,}/)
    .filter((p) => p.trim().length > 0)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`)
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(memo.id)} - ${escapeHtml(memo.title)}</title>
<style>
  body { font-family: Inter, -apple-system, BlinkMacSystemFont, sans-serif; color: #000; background: #fff; max-width: 780px; margin: 40px auto; padding: 0 24px; line-height: 1.6; }
  .doc-id { font-family: ui-monospace, Menlo, monospace; font-size: 12px; color: #C93227; font-weight: 700; letter-spacing: 0.04em; }
  h1 { font-size: 28px; font-weight: 900; margin: 8px 0 16px; }
  .meta { background: #F8F7F3; border: 1px solid #D9D9D9; border-radius: 12px; padding: 14px 18px; font-size: 13px; margin-bottom: 24px; }
  .letterhead { border-top: 3px solid #000; border-bottom: 1px solid #D9D9D9; padding: 16px 0; margin-bottom: 24px; }
  .lh-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; font-size: 13px; }
  .actions { background: #FAFAFA; border: 1px solid #D9D9D9; border-radius: 12px; padding: 14px 18px; margin-top: 24px; }
  .signatory { margin-top: 48px; text-align: right; }
  .sig-space { height: 56px; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <div class="doc-id">${escapeHtml(memo.id)} &bull; ${escapeHtml(memo.workspace.toUpperCase())}</div>
  <h1>${escapeHtml(memo.title)}</h1>
  <div class="meta">
    <strong>Date:</strong> ${escapeHtml(memo.meetingDate || 'N/A')} ${escapeHtml(memo.meetingTime)}${memo.meetingEndTime ? ` - ${escapeHtml(memo.meetingEndTime)}` : ''} &bull;
    <strong>Location:</strong> ${escapeHtml(memo.location || 'N/A')} &bull;
    <strong>Host:</strong> ${escapeHtml(memo.leaderName || 'N/A')} &bull;
    <strong>Attendees:</strong> ${memo.attendees.length}
  </div>
  ${letterBlock}
  <main>${bodyParagraphs}</main>
  ${actionRows}
  ${signatoryBlock}
</body>
</html>
`;
}
