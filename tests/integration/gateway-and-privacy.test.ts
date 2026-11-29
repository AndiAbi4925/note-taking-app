import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startLocalGateway, type RunningGateway } from '../../server/src/gateway';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    await cleanups.pop()!();
  }
});

async function bootTempGateway(): Promise<{ gw: RunningGateway; root: string }> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-gw-test-'));
  const gw = await startLocalGateway({ workspaceRoot: root });
  cleanups.push(async () => {
    await gw.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { gw, root };
}

describe('Unit 6: Loopback Gateway, Dictionary Duplicate Guard, History Opt-Out, Scoped Delete, and FX-08 Canary Privacy', () => {
  it('enforces per-launch loopback session token auth on 127.0.0.1 (N10)', async () => {
    const { gw } = await bootTempGateway();
    const unauth = await fetch(`${gw.url}/api/v1/health`);
    expect(unauth.status).toBe(401);

    const auth = await fetch(`${gw.url}/api/v1/health`, {
      headers: { 'X-Nome-Session-Token': gw.token }
    });
    expect(auth.status).toBe(200);
    const json = (await auth.json()) as { ok: boolean; remoteTelemetryEnabled: boolean };
    expect(json.ok).toBe(true);
    expect(json.remoteTelemetryEnabled).toBe(false);
  });

  it('rejects case- and whitespace-insensitive duplicate dictionary terms and honors removals on next session (U18)', async () => {
    const { gw } = await bootTempGateway();
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };

    const add1 = await fetch(`${gw.url}/api/v1/dictionary`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ displayTerm: 'processInvoice', notes: 'camelCase identifier' })
    });
    expect(add1.status).toBe(201);
    const { entry } = (await add1.json()) as { entry: { id: string } };

    // Duplicate with different casing and extra spaces must return 409
    const dup = await fetch(`${gw.url}/api/v1/dictionary`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ displayTerm: '  ProcessInvoice  ' })
    });
    expect(dup.status).toBe(409);

    // Transcribe uses active term
    const t1 = await fetch(`${gw.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ simulatedTranscript: 'run process invoice now', mode: 'clean', language: 'en' })
    });
    const j1 = (await t1.json()) as { result: { selectedText: string } };
    expect(j1.result.selectedText).toContain('processInvoice');

    // Remove term -> next session no longer restores it
    const del = await fetch(`${gw.url}/api/v1/dictionary/${entry.id}`, { method: 'DELETE', headers });
    expect(del.status).toBe(200);

    const t2 = await fetch(`${gw.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ simulatedTranscript: 'run process invoice now', mode: 'clean', language: 'en' })
    });
    const j2 = (await t2.json()) as { result: { selectedText: string } };
    expect(j2.result.selectedText).not.toContain('processInvoice');
  });

  it('respects History opt-out and scopes History deletion strictly without touching local .md Memos (U19, U21)', async () => {
    const { gw } = await bootTempGateway();
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };

    // Create a local Memo first
    const mRes = await fetch(`${gw.url}/api/v1/memos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace: 'weekly-team-sync',
        title: 'Protected Local Memo',
        bodyMarkdown: 'Must survive History deletion.'
      })
    });
    expect(mRes.status).toBe(201);

    // Record 1 dictation while saveHistory is ON
    await fetch(`${gw.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ simulatedTranscript: 'First recorded dictation.', mode: 'clean', language: 'en' })
    });

    // Turn saveHistory OFF -> new dictation must not be stored in History
    await fetch(`${gw.url}/api/v1/settings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ saveHistory: false })
    });
    await fetch(`${gw.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ simulatedTranscript: 'Opted out private line.', mode: 'clean', language: 'en' })
    });

    const histBefore = (await (await fetch(`${gw.url}/api/v1/history`, { headers })).json()) as {
      items: Array<{ deliveredText: string }>;
    };
    expect(histBefore.items).toHaveLength(1);
    expect(histBefore.items[0].deliveredText).toContain('First recorded dictation');

    // Scoped export of dictionary only must NOT contain memos or history
    const expDict = (await (
      await fetch(`${gw.url}/api/v1/data/export`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ scope: 'dictionary' })
      })
    ).json()) as { data: Record<string, unknown> };
    expect(Object.keys(expDict.data)).toEqual(['dictionary']);

    // Delete History scope -> History becomes empty while Memo remains intact on disk
    await fetch(`${gw.url}/api/v1/data/delete`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ scope: 'history' })
    });
    const histAfter = (await (await fetch(`${gw.url}/api/v1/history`, { headers })).json()) as { items: unknown[] };
    const memosAfter = (await (await fetch(`${gw.url}/api/v1/memos`, { headers })).json()) as { memos: unknown[] };
    expect(histAfter.items).toHaveLength(0);
    expect(memosAfter.memos).toHaveLength(1);
  });

  it('FX-08: guarantees zero canary transcript leaks in diagnostics/logs and zero audio files on disk (U22, U23)', async () => {
    const { gw, root } = await bootTempGateway();
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };
    const canary = 'KANARI-RAHASIA-94821-UNHAS';

    await fetch(`${gw.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        simulatedTranscript: `Please keep ${canary} completely private.`,
        mode: 'clean',
        language: 'en'
      })
    });

    await fetch(`${gw.url}/api/v1/memos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workspace: 'idea-exploration',
        title: `Memo ${canary}`,
        bodyMarkdown: `Body containing ${canary}`
      })
    });

    const diagRes = await fetch(`${gw.url}/api/v1/diagnostics`, { headers });
    const diagText = await diagRes.text();
    expect(diagText).not.toContain(canary);

    const diskLogPath = path.join(root, '.nome-meta', 'diagnostics.jsonl');
    expect(fs.existsSync(diskLogPath)).toBe(true);
    const diskLogText = fs.readFileSync(diskLogPath, 'utf8');
    expect(diskLogText).not.toContain(canary);

    // Scan entire workspace tree for zero persistent audio files (U22)
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });
    const allFiles = walk(root);
    const audioFiles = allFiles.filter((f) => /\.(wav|pcm|mp3|m4a|ogg|webm)$/i.test(f));
    expect(audioFiles).toHaveLength(0);
  });
});
