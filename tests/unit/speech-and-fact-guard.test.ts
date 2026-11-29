import { describe, expect, it } from 'vitest';
import { applyDictionaryTerms, runCleanupPipeline } from '../../server/src/speech/cleanupPipeline';
import { evaluateCriticalFacts } from '../../server/src/speech/factGuard';
import {
  buildMinimalExternalPayload,
  MAX_DICTIONARY_PROMPT_TERMS,
  transcribeAndClean
} from '../../server/src/speech/providers';
import { NomeDatabase } from '../../server/src/storage/database';
import { UsageLedger } from '../../server/src/speech/usageLedger';

describe('Unit 4: Cleanup Pipeline, Critical Fact Safety Gate, Speech Router, and Usage Ledger', () => {
  it('FX-01: distinguishes Clean vs Verbatim on bilingual ID-EN backtrack speech (U10, U11)', () => {
    const input = 'Tolong kirim revised deck ke Kak Dara hari Kamis, eh Jumat jam tiga';
    const clean = runCleanupPipeline(input, { mode: 'clean', language: 'bilingual', dictionaryTerms: ['Kak Dara'] });
    const verbatim = runCleanupPipeline(input, { mode: 'verbatim', language: 'bilingual', dictionaryTerms: ['Kak Dara'] });

    expect(clean.selectedText).toContain('revised deck');
    expect(clean.selectedText).toContain('Kak Dara');
    expect(clean.selectedText).toContain('hari Jumat jam tiga');
    expect(clean.selectedText).not.toContain('Kamis');
    expect(verbatim.selectedText).toContain('hari Kamis, eh Jumat');
  });

  it('FX-02 & FX-09: protects Indonesian and English currency amounts, backtracks, and negations (U12)', async () => {
    const idRes = await transcribeAndClean({
      sessionId: 'ses-fx02',
      provider: 'local',
      simulatedTranscript: 'Anggarannya satu juta lima ratus ribu rupiah, bukan lima juta.',
      durationMs: 2500,
      mode: 'clean',
      language: 'id'
    });
    expect(idRes.deliveryEligibility).toBe('auto_insert');
    expect(idRes.selectedText).toContain('bukan lima juta');

    // Simulate a faulty cleanup dropping a currency amount or negation
    const badAmount = evaluateCriticalFacts(
      'Transfer $1,500, not $5,000, on Friday at 3 PM.',
      'Transfer $1,500 on Friday at 3 PM.'
    );
    expect(badAmount.safeForAutoInsert).toBe(false);
    expect(badAmount.flags).toContain('AMOUNT_OR_NUMBER_CHANGED');
    expect(badAmount.flags).toContain('NEGATION_CHANGED');

    // Valid FX-09 English backtrack + currency + negation
    const enRes = await transcribeAndClean({
      sessionId: 'ses-fx09',
      provider: 'local',
      simulatedTranscript: 'Transfer $1,500, not $5,000, on Thursday, uh Friday at 3 PM.',
      durationMs: 2200,
      mode: 'clean',
      language: 'en'
    });
    expect(enRes.deliveryEligibility).toBe('auto_insert');
    expect(enRes.selectedText).toContain('$1,500');
    expect(enRes.selectedText).toContain('not $5,000');
    expect(enRes.selectedText).toContain('Friday at 3 PM');
    expect(enRes.selectedText).not.toContain('Thursday');
  });

  it('FX-03: preserves camelCase dictionary terms on boundaries without corrupting substrings (U18)', () => {
    const out = runCleanupPipeline('run process invoice with retry count three', {
      mode: 'clean',
      language: 'en',
      dictionaryTerms: ['processInvoice', 'retryCount', 'API']
    });
    expect(out.selectedText).toContain('processInvoice');
    expect(out.selectedText).toContain('retryCount');
    expect(out.selectedText).toContain('three');

    // Ensure "API" does not falsely replace substring inside "rapid" or "capital"
    const boundary = applyDictionaryTerms('rapid capital api call', ['API']);
    expect(boundary.text).toBe('rapid capital API call');

    // Fact guard catches dropped code identifier
    const brokenCode = evaluateCriticalFacts(
      'Run processInvoice with retryCount 3.',
      'Run process with count 3.',
      ['processInvoice', 'retryCount']
    );
    expect(brokenCode.safeForAutoInsert).toBe(false);
    expect(brokenCode.flags).toContain('CODE_IDENTIFIER_CHANGED');
  });

  it('FX-04, FX-05, FX-10: blocks dropped conditionals and treats draft instructions strictly as plain text (U12, U13)', () => {
    const droppedCond = evaluateCriticalFacts('We can ship if QA approves.', 'We can ship when QA approves.');
    expect(droppedCond.safeForAutoInsert).toBe(false);
    expect(droppedCond.flags).toContain('CONDITIONAL_CHANGED');

    const fx05 = runCleanupPipeline('Tulis di draf, jangan kirim pesan dulu', { mode: 'clean', language: 'id' });
    expect(fx05.selectedText).toBe('Tulis di draf, jangan kirim pesan dulu.');

    const fx10 = runCleanupPipeline('Draft this note, do not send it yet', { mode: 'clean', language: 'en' });
    expect(fx10.selectedText).toBe('Draft this note, do not send it yet.');
  });

  it('minimizes external ASR payload metadata and wires Groq / Deepgram adapters cleanly (U24, N08)', async () => {
    const hugeDict = Array.from({ length: 80 }, (_, i) => `Term${i}`);
    const meta = buildMinimalExternalPayload('deepgram', 'bilingual', hugeDict);
    expect(meta.boundedDictionaryTerms).toHaveLength(MAX_DICTIONARY_PROMPT_TERMS);
    expect(meta.includesWindowTitle).toBe(false);
    expect(meta.includesClipboard).toBe(false);
    expect(meta.includesSurroundingText).toBe(false);
    expect(meta.languageParam).toBe('multi');

    // Verify cloud provider refuses cleanly when no BYO key is present
    await expect(
      transcribeAndClean({
        sessionId: 'ses-nokey',
        provider: 'groq',
        pcm16: Buffer.alloc(320),
        durationMs: 1000,
        mode: 'clean',
        language: 'en'
      })
    ).rejects.toThrow(/MISSING_API_KEY/);

    // Verify Deepgram adapter request structure using mocked fetch (no live key needed)
    let capturedUrl = '';
    const dgRes = await transcribeAndClean({
      sessionId: 'ses-dg-mock',
      provider: 'deepgram',
      pcm16: Buffer.alloc(320),
      durationMs: 1200,
      mode: 'clean',
      language: 'bilingual',
      dictionaryTerms: ['processInvoice'],
      apiKey: 'mock-test-key',
      fetchImpl: (async (url: string | URL) => {
        capturedUrl = String(url);
        return new Response(
          JSON.stringify({
            results: { channels: [{ alternatives: [{ transcript: 'check processInvoice now', confidence: 0.97 }] }] }
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch
    });
    expect(capturedUrl).toContain('model=nova-3');
    expect(capturedUrl).toContain('keyterm=processInvoice');
    expect(dgRes.selectedText).toBe('Check processInvoice now.');
  });

  it('tracks local usage idempotently and enforces optional voluntary soft budget cap without paywall (U26)', () => {
    const db = new NomeDatabase(':memory:');
    db.ensureProfile('default', 'Personal', '/tmp/nome');
    const ledger = new UsageLedger(db);

    expect(
      ledger.recordCompletedSession({
        sessionId: 'ses-1',
        profileId: 'default',
        provider: 'groq',
        durationMs: 60_000,
        wordCount: 140,
        terminalState: 'delivered'
      })
    ).toBe(true);

    // Retry with same sessionId must NOT double-count
    expect(
      ledger.recordCompletedSession({
        sessionId: 'ses-1',
        profileId: 'default',
        provider: 'groq',
        durationMs: 60_000,
        wordCount: 140,
        terminalState: 'retry'
      })
    ).toBe(false);

    const summary = ledger.getSummary('default', 1);
    expect(summary.totalSessions).toBe(1);
    expect(summary.weeklyMinutesUsed).toBe(1);
    expect(summary.budgetReached).toBe(true);
    expect(summary.remainingMinutes).toBe(0);
    db.close();
  });
});
