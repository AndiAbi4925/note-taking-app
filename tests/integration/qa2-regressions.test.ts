import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startLocalGateway, type RunningGateway } from '../../server/src/gateway';
import {
  computeRms,
  downsampleFloat32,
  float32ToPcm16Bytes,
  uint8ToBase64
} from '../../app/src/lib/audioCapture';
import { evaluatePreflightTarget, revalidateTargetForInsertion } from '../../server/src/session/focusGuard';
import { encodePcm16ToWav } from '../../server/src/speech/providers';

const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    await cleanups.pop()!();
  }
});

async function bootTempGateway(withGroqKey = false): Promise<{ gw: RunningGateway; root: string }> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-qa2-reg-'));
  const gw = await startLocalGateway({
    workspaceRoot: root,
    getProviderApiKey: (provider) => (withGroqKey && provider === 'groq' ? 'gsk_mock_key' : null)
  });
  cleanups.push(async () => {
    await gw.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  return { gw, root };
}

describe('Phase 7 QA Round 2 Regression Verification (DEF-201..DEF-205)', () => {
  it('DEF-201: computes accurate RMS levels and converts 48kHz Float32 audio into 16kHz PCM16 base64 WAV cleanly', () => {
    const silent = new Float32Array(4800);
    expect(computeRms(silent)).toBe(0);

    const tone = new Float32Array(4800);
    for (let i = 0; i < tone.length; i++) tone[i] = Math.sin((2 * Math.PI * 440 * i) / 48000) * 0.5;
    expect(computeRms(tone)).toBeGreaterThan(0.3);

    const ds = downsampleFloat32(tone, 48000, 16000);
    expect(ds.length).toBe(1600);
    const pcmBytes = float32ToPcm16Bytes(ds);
    expect(pcmBytes.length).toBe(3200);
    const b64 = uint8ToBase64(pcmBytes);
    const wav = encodePcm16ToWav(Buffer.from(b64, 'base64'));
    expect(wav.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(wav.length).toBe(44 + 3200);
  });

  it('DEF-202: enforces /api/v1/sessions/preflight (offline, missing key, soft cap) and returns 429 on exceeded BYO soft cap', async () => {
    const { gw } = await bootTempGateway(false);
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };

    // Local engine stays ready even when clientOffline = true
    const localOffline = (await (
      await fetch(`${gw.url}/api/v1/sessions/preflight`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ provider: 'local', clientOffline: true })
      })
    ).json()) as { ok: boolean };
    expect(localOffline.ok).toBe(true);

    // Cloud provider offline blocked
    const cloudOffline = (await (
      await fetch(`${gw.url}/api/v1/sessions/preflight`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ provider: 'groq', clientOffline: true })
      })
    ).json()) as { ok: boolean; code: string };
    expect(cloudOffline.ok).toBe(false);
    expect(cloudOffline.code).toBe('OFFLINE_CLOUD_PROVIDER');

    // Cloud provider missing key blocked
    const missingKey = (await (
      await fetch(`${gw.url}/api/v1/sessions/preflight`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ provider: 'groq', clientOffline: false })
      })
    ).json()) as { ok: boolean; code: string };
    expect(missingKey.ok).toBe(false);
    expect(missingKey.code).toBe('MISSING_API_KEY');

    // Now boot with key and exceed voluntary soft cap -> 429 BUDGET_LIMIT_REACHED
    const { gw: gw2 } = await bootTempGateway(true);
    const h2 = { 'X-Nome-Session-Token': gw2.token, 'Content-Type': 'application/json' };
    await fetch(`${gw2.url}/api/v1/settings`, {
      method: 'PUT',
      headers: h2,
      body: JSON.stringify({ softCapMinutes: 1 })
    });
    gw2.service.usage.recordCompletedSession({
      sessionId: 'ses-cap-1',
      profileId: 'default',
      provider: 'groq',
      durationMs: 65_000,
      wordCount: 120,
      terminalState: 'delivered'
    });

    const preCap = (await (
      await fetch(`${gw2.url}/api/v1/sessions/preflight`, {
        method: 'POST',
        headers: h2,
        body: JSON.stringify({ provider: 'groq', clientOffline: false })
      })
    ).json()) as { ok: boolean; code: string };
    expect(preCap.ok).toBe(false);
    expect(preCap.code).toBe('BUDGET_LIMIT_REACHED');

    const txRes = await fetch(`${gw2.url}/api/v1/sessions/transcribe`, {
      method: 'POST',
      headers: h2,
      body: JSON.stringify({ provider: 'groq', durationMs: 1000 })
    });
    expect(txRes.status).toBe(429);
  });

  it('DEF-203: enforces preflight SecureField block and commit-time FocusChanged / UIPI fail-closed checks', () => {
    const base = {
      platform: 'darwin' as const,
      pid: 101,
      appName: 'Notes',
      bundleOrExeId: 'com.apple.notes',
      windowId: 'w1',
      elementRole: 'AXTextArea',
      elementIdentifier: 'note-body',
      selectionHash: 'sel-10-0',
      isSecureField: false,
      isTerminalApp: false,
      isElevatedUipi: false,
      isTextEditable: true,
      capturedAtMs: Date.now()
    };

    expect(evaluatePreflightTarget({ ...base, isSecureField: true }).allowRecording).toBe(false);
    expect(revalidateTargetForInsertion(base, base).allowAutoInsert).toBe(true);
    expect(revalidateTargetForInsertion(base, { ...base, pid: 202, appName: 'Mail' }).reason).toBe('FocusChanged');
    expect(revalidateTargetForInsertion(base, { ...base, isElevatedUipi: true }).reason).toBe('UIPIBlocked');
  });

  it('DEF-204: blank draft POST creates zero .md files on disk (U20)', async () => {
    const { gw, root } = await bootTempGateway(false);
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };

    const res = await fetch(`${gw.url}/api/v1/memos`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ workspace: 'idea-exploration', title: '   ', bodyMarkdown: '   ' })
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { memo: unknown };
    expect(json.memo).toBeNull();
    expect(fs.readdirSync(path.join(root, 'idea-exploration'))).toHaveLength(0);
  });

  it('DEF-205: exposes GET and POST /api/v1/profiles for account-free isolated local profiles (U28)', async () => {
    const { gw } = await bootTempGateway(false);
    const headers = { 'X-Nome-Session-Token': gw.token, 'Content-Type': 'application/json' };

    const created = await fetch(`${gw.url}/api/v1/profiles`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'Campus QA' })
    });
    expect(created.status).toBe(201);

    const listed = (await (await fetch(`${gw.url}/api/v1/profiles`, { headers })).json()) as {
      activeProfileId: string;
      profiles: Array<{ id: string; name: string }>;
    };
    expect(listed.activeProfileId).toBe('default');
    expect(listed.profiles.map((p) => p.id)).toContain('campus-qa');
  });
});
