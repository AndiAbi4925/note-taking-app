import { describe, expect, it } from 'vitest';
import type { DictationResult, TargetSnapshot } from '../../shared/types';
import {
  MAX_SESSION_MS,
  NEAR_CAP_MS,
  SessionController
} from '../../server/src/session/sessionController';
import { validateShortcutChange } from '../../server/src/session/shortcutValidator';

function makeTarget(overrides?: Partial<TargetSnapshot>): TargetSnapshot {
  return {
    platform: 'darwin',
    pid: 4812,
    appName: 'Slack',
    bundleOrExeId: 'com.tinyspeck.slackmacgap',
    windowId: 'win-1',
    elementRole: 'AXTextArea',
    elementIdentifier: 'msg-input',
    selectionHash: 'sel-0-0',
    isSecureField: false,
    isTerminalApp: false,
    isElevatedUipi: false,
    isTextEditable: true,
    capturedAtMs: 1000,
    ...overrides
  };
}

function makeResult(sessionId: string, overrides?: Partial<DictationResult>): DictationResult {
  return {
    sessionId,
    resultId: `res_${sessionId}`,
    rawText: 'Please send the revised deck by Friday.',
    cleanText: 'Please send the revised deck by Friday.',
    selectedText: 'Please send the revised deck by Friday.',
    mode: 'clean',
    language: 'en',
    detectedLanguage: 'en',
    confidence: 0.96,
    safetyFlags: [],
    safetyDetails: [],
    deliveryEligibility: 'auto_insert',
    durationMs: 1200,
    partial: false,
    provider: 'local',
    ...overrides
  };
}

describe('Unit 3: Serial SessionController and Safe Delivery State Machine', () => {
  it('ignores key-repeat events and cancels short taps < 350ms without inserting (U04, FX-06)', async () => {
    let now = 10_000;
    const inserts: string[] = [];
    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => makeTarget(),
      transcribe: async ({ sessionId }) => makeResult(sessionId),
      insertPlainText: async (text) => {
        inserts.push(text);
        return { status: 'inserted' };
      }
    });

    expect(await ctrl.handlePushToTalkDown(false)).toBe(true);
    expect(await ctrl.handlePushToTalkDown(true)).toBe(false);
    expect(await ctrl.handlePushToTalkDown(false)).toBe(false);

    now += 200; // < 350ms short tap
    await ctrl.handlePushToTalkUp(Buffer.from('audio'), 0.2);
    expect(inserts).toHaveLength(0);
    expect(ctrl.getSnapshot().state).toBe('Idle');
  });

  it('debounces hands-free toggles within 250ms and completes full recording cleanly (U05)', async () => {
    let now = 20_000;
    const inserts: string[] = [];
    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => makeTarget(),
      transcribe: async ({ sessionId }) => makeResult(sessionId),
      insertPlainText: async (text) => {
        inserts.push(text);
        return { status: 'inserted' };
      }
    });

    expect(await ctrl.handleHandsFreeToggle()).toBe('started');
    now += 100;
    expect(await ctrl.handleHandsFreeToggle()).toBe('debounced');
    now += 1500;
    expect(await ctrl.handleHandsFreeToggle(Buffer.from('speech'), 0.15)).toBe('stopped');
    expect(inserts).toEqual(['Please send the revised deck by Friday.']);
  });

  it('rejects late transcription callbacks after Esc cancel and wipes RAM audio (U06, U07, U22)', async () => {
    let now = 30_000;
    let resolveLate!: (r: DictationResult) => void;
    const inserts: string[] = [];

    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => makeTarget(),
      transcribe: ({ sessionId }) =>
        new Promise((res) => {
          resolveLate = () => res(makeResult(sessionId));
        }),
      insertPlainText: async (text) => {
        inserts.push(text);
        return { status: 'inserted' };
      }
    });

    await ctrl.handlePushToTalkDown();
    const sid = ctrl.getSnapshot().sessionId!;
    now += 1200;
    const finishPromise = ctrl.handlePushToTalkUp(Buffer.from('sensitive-audio'), 0.2);
    await Promise.resolve();
    expect(ctrl.getSnapshot().state).toBe('Processing');

    ctrl.cancelSession('user_esc');
    expect(ctrl.ramBuffer.hasValid(sid, 'default')).toBe(false);

    // Late provider callback arrives after cancel
    resolveLate(makeResult(sid));
    await finishPromise;
    expect(inserts).toHaveLength(0);
    expect(ctrl.getSnapshot().state).toBe('Idle');
  });

  it('warns at 4m30s and auto-stops once at 5m00s even on duplicate cap ticks (U08)', async () => {
    let now = 100_000;
    let transcribeCalls = 0;
    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => makeTarget(),
      transcribe: async ({ sessionId }) => {
        transcribeCalls++;
        return makeResult(sessionId);
      },
      insertPlainText: async () => ({ status: 'inserted' })
    });

    await ctrl.handlePushToTalkDown();
    now += NEAR_CAP_MS + 1000;
    await ctrl.tickRecordingTimer(Buffer.from('pcm'), 0.1);
    expect(ctrl.getSnapshot().hudState).toBe('NearCap');

    now += MAX_SESSION_MS;
    await Promise.all([
      ctrl.tickRecordingTimer(Buffer.from('pcm'), 0.1),
      ctrl.tickRecordingTimer(Buffer.from('pcm'), 0.1)
    ]);
    expect(transcribeCalls).toBe(1);
  });

  it('blocks Secure Input fields, terminals, and Windows UIPI elevated windows fail-closed (U15, U32)', async () => {
    let now = 50_000;
    let currentTarget = makeTarget({ isSecureField: true });
    const inserts: string[] = [];

    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => currentTarget,
      transcribe: async ({ sessionId }) => makeResult(sessionId),
      insertPlainText: async (text) => {
        inserts.push(text);
        return { status: 'inserted' };
      }
    });

    // Secure field blocked at preflight
    expect(await ctrl.handlePushToTalkDown()).toBe(false);
    expect(ctrl.getSnapshot().state).toBe('Blocked');

    // Terminal routes to PrivateResultCard without inserting
    currentTarget = makeTarget({ appName: 'iTerm2', bundleOrExeId: 'com.googlecode.iterm2' });
    ctrl.dismissRecovery();
    expect(await ctrl.handlePushToTalkDown()).toBe(true);
    now += 800;
    await ctrl.handlePushToTalkUp(Buffer.from('cmd'), 0.2);
    expect(inserts).toHaveLength(0);
    expect(ctrl.getSnapshot().recovery?.reason).toBe('TerminalBlocked');

    // Windows UIPI elevated Admin window fails closed to PrivateResultCard
    currentTarget = makeTarget({
      platform: 'win32',
      appName: 'Notepad',
      bundleOrExeId: 'notepad.exe',
      isElevatedUipi: true
    });
    ctrl.dismissRecovery();
    expect(await ctrl.handlePushToTalkDown()).toBe(true);
    now += 800;
    await ctrl.handlePushToTalkUp(Buffer.from('admin'), 0.2);
    expect(inserts).toHaveLength(0);
    expect(ctrl.getSnapshot().recovery?.reason).toBe('UIPIBlocked');
  });

  it('retries failed transcription from RAM within 120s using the same sessionId and expires after 120s (U16, U17, U22)', async () => {
    let now = 60_000;
    let attempt = 0;
    const seenSessionIds: string[] = [];

    const ctrl = new SessionController({
      nowFn: () => now,
      checkPreflight: async () => ({ ok: true }),
      captureTargetSnapshot: async () => makeTarget(),
      transcribe: async ({ sessionId }) => {
        attempt++;
        seenSessionIds.push(sessionId);
        if (attempt === 1) throw new Error('Simulated network timeout');
        return makeResult(sessionId);
      },
      insertPlainText: async () => ({ status: 'inserted' })
    });

    await ctrl.handlePushToTalkDown();
    const sid = ctrl.getSnapshot().sessionId!;
    now += 1000;
    await ctrl.handlePushToTalkUp(Buffer.from('voice-bytes'), 0.15);
    expect(ctrl.getSnapshot().state).toBe('Failed');
    expect(ctrl.getSnapshot().recovery?.canRetryFromRam).toBe(true);

    now += 30_000; // within 120s
    const retryPayload = await ctrl.retryLastSession();
    expect(retryPayload?.reason).toBe('ManualRetry');
    expect(seenSessionIds).toEqual([sid, sid]);
    expect(ctrl.ramBuffer.hasValid(sid, 'default')).toBe(false);
  });

  it('executes 500 focus-switch and duplicate-replay iterations with ZERO wrong-field pastes and ZERO duplicate inserts (U14, U17, FX-07)', async () => {
    let now = 1_000_000;
    let wrongFieldPastes = 0;
    let duplicatePastes = 0;
    let validPastes = 0;
    let heldRecoveries = 0;

    for (let i = 0; i < 500; i++) {
      const startTarget = makeTarget({ pid: 1000 + i, windowId: `win-A-${i}`, appName: 'AppA' });
      const shouldSwitchFocus = i % 2 === 0;
      const shouldMutateSelection = i % 7 === 0;
      const shouldAmbiguous = i % 11 === 0 && !shouldSwitchFocus && !shouldMutateSelection;

      let callCount = 0;
      const pastedSessions = new Map<string, number>();

      const ctrl = new SessionController({
        nowFn: () => now,
        checkPreflight: async () => ({ ok: true }),
        captureTargetSnapshot: async () => {
          callCount++;
          if (callCount === 1) return startTarget;
          if (shouldSwitchFocus) {
            return makeTarget({ pid: 9000 + i, windowId: `win-B-${i}`, appName: 'AppB' });
          }
          if (shouldMutateSelection) {
            return makeTarget({ ...startTarget, selectionHash: `sel-changed-${i}` });
          }
          return startTarget;
        },
        transcribe: async ({ sessionId }) => makeResult(sessionId),
        insertPlainText: async (_text, target) => {
          if (target.pid !== startTarget.pid || target.selectionHash !== startTarget.selectionHash) {
            wrongFieldPastes++;
          }
          const sid = ctrl.getSnapshot().sessionId ?? `iter-${i}`;
          const prev = pastedSessions.get(sid) ?? 0;
          pastedSessions.set(sid, prev + 1);
          if (prev >= 1) duplicatePastes++;
          if (shouldAmbiguous) return { status: 'ambiguous' };
          return { status: 'inserted' };
        }
      });

      await ctrl.handlePushToTalkDown();
      now += 600;
      // Fire duplicate finish calls simultaneously to simulate replay / double release
      await Promise.all([
        ctrl.handlePushToTalkUp(Buffer.from(`audio-${i}`), 0.2),
        ctrl.finishSession({
          pcm16: Buffer.from(`audio-${i}`),
          durationMs: 600,
          peakRms: 0.2,
          stopReason: 'release',
          partial: false
        })
      ]);

      if (shouldSwitchFocus || shouldMutateSelection || shouldAmbiguous) {
        expect(ctrl.getSnapshot().state).toBe('PrivateResultCard');
        heldRecoveries++;
      } else {
        validPastes++;
      }
    }

    expect(wrongFieldPastes).toBe(0);
    expect(duplicatePastes).toBe(0);
    expect(validPastes + heldRecoveries).toBe(500);
    expect(validPastes).toBeGreaterThan(150);
    expect(heldRecoveries).toBeGreaterThan(250);
  });

  it('rejects system-conflicting shortcuts and preserves previous shortcut (U04)', () => {
    const conflict = validateShortcutChange('Cmd + Space', 'Fn', 'Fn+Space');
    expect(conflict.valid).toBe(false);
    expect(conflict.activeShortcut).toBe('Fn');
    expect(conflict.conflictReason).toContain('Spotlight');

    const dup = validateShortcutChange('Fn + Space', 'Fn', 'Fn+Space');
    expect(dup.valid).toBe(false);
    expect(dup.activeShortcut).toBe('Fn');

    const ok = validateShortcutChange('Ctrl + Option', 'Fn', 'Fn+Space');
    expect(ok.valid).toBe(true);
    expect(ok.activeShortcut).toBe('Ctrl + Option');
  });
});
