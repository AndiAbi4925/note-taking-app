import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  FolderKanban,
  FolderOpen,
  Home,
  Mic,
  Plus,
  Settings as SettingsIcon
} from 'lucide-react';
import type {
  AppSettings,
  AudioDeviceInfo,
  DictationHistoryItem,
  DictionaryEntry,
  HudVisualState,
  MemoDocument,
  PermissionStatus,
  RecoveryPayload,
  SpeechProviderId,
  TargetSnapshot,
  WorkspaceSummary
} from '../../shared/types';
import { NOME_BRAND } from '../../shared/brand';
import { deriveMemoTitleFromText } from '../../shared/textUtils';
import { evaluatePreflightTarget, revalidateTargetForInsertion } from '../../server/src/session/focusGuard';
import { LiveMicRecorder, normalizeAudioDevices } from './lib/audioCapture';
import { nomeApi } from './lib/api';
import { RecordingHud } from './components/RecordingHud';
import { ResultRecoveryCard } from './components/ResultRecoveryCard';
import { OnboardingFlow } from './components/OnboardingFlow';
import { WorkspacesView } from './components/WorkspacesView';
import { MemoEditorView } from './components/MemoEditorView';
import { HistoryView } from './components/HistoryView';
import { DictionaryView } from './components/DictionaryView';
import { SettingsView } from './components/SettingsView';
import { ConfirmModal } from './components/ConfirmModal';

type NavTab = 'home' | 'workspaces' | 'history' | 'dictionary' | 'settings';

export const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [nav, setNav] = useState<NavTab>('home');

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [permissions, setPermissions] = useState<PermissionStatus>({
    microphone: 'unknown',
    accessibility: 'denied',
    platform: 'darwin'
  });
  const [fnWatcherStatus, setFnWatcherStatus] = useState<{ active: boolean; reason: string }>({
    active: false,
    reason: 'initializing'
  });
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [memos, setMemos] = useState<MemoDocument[]>([]);
  const [activeMemo, setActiveMemo] = useState<MemoDocument | null>(null);
  const [historyItems, setHistoryItems] = useState<DictationHistoryItem[]>([]);
  const [dictionaryEntries, setDictionaryEntries] = useState<DictionaryEntry[]>([]);
  const [usageSummary, setUsageSummary] = useState<{
    totalSessions: number;
    weeklyMinutesUsed: number;
    weeklyWordsCount: number;
    softCapMinutes: number | null;
    remainingMinutes: number | null;
    budgetReached: boolean;
  } | null>(null);

  const [buildInfo, setBuildInfo] = useState({ version: '1.0.0', schemaVersion: 2, platform: 'darwin', arch: 'arm64' });
  const [selectedWorkspace, setSelectedWorkspace] = useState<string | null>(null);
  const [memoSearch, setMemoSearch] = useState('');
  const [memoStatusFilter, setMemoStatusFilter] = useState<'all' | 'draft' | 'completed'>('all');
  const [historySearch, setHistorySearch] = useState('');
  const [dictSearch, setDictSearch] = useState('');

  // Dictation HUD & Recovery state
  const [hudState, setHudState] = useState<HudVisualState>('Ready');
  const [hudMessage, setHudMessage] = useState('Ready to dictate');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [rmsLevel, setRmsLevel] = useState(0.2);
  const [recovery, setRecovery] = useState<RecoveryPayload | null>(null);
  const [quickDraftText, setQuickDraftText] = useState(
    'Please send the revised deck to Dara on Thursday, uh Friday at 3 PM. Approved budget is $1,500, not $5,000.'
  );
  const [toast, setToast] = useState<string | null>(null);

  const [pendingDeleteScope, setPendingDeleteScope] = useState<'history' | 'dictionary' | 'memos' | null>(null);
  const [pendingDeleteMemo, setPendingDeleteMemo] = useState<MemoDocument | null>(null);
  const [profiles, setProfiles] = useState<Array<{ id: string; name: string; workspaceRoot: string }>>([]);

  const timerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const hudAutoClearTimerRef = useRef<number | null>(null);
  const recordingStartRef = useRef<number>(0);
  const recorderRef = useRef<LiveMicRecorder | null>(null);
  const lockedTargetRef = useRef<TargetSnapshot | null>(null);
  const externalTriggerRef = useRef<boolean>(false);
  const handsFreeRef = useRef<boolean>(false);
  const isStartingRef = useRef<boolean>(false);
  const pendingReleaseRef = useRef<boolean>(false);
  const ipcActionsRef = useRef<{
    hudState: HudVisualState;
    defaultWorkspace: string;
    startDictation: (fromExternalHotkey?: boolean, handsFree?: boolean) => Promise<void>;
    finishDictation: () => Promise<void>;
    cancelDictation: () => void;
    createMemo: (slug: string) => Promise<void>;
  } | null>(null);

  const playSoundCue = useCallback(
    (kind: 'start' | 'done') => {
      if (!settings?.soundCuesEnabled || typeof AudioContext === 'undefined') return;
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = kind === 'start' ? 660 : 880;
        gain.gain.value = 0.04;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
        osc.onended = () => void ctx.close();
      } catch {
        // Non-fatal if AudioContext cannot start
      }
    },
    [settings?.soundCuesEnabled]
  );

  const clearToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 3500);
  }, []);

  const refreshData = useCallback(async () => {
    const [wsList, memoList, histList, dictList, usage, stg, profRes] = await Promise.all([
      nomeApi.listWorkspaces(),
      nomeApi.listMemos({
        workspace: selectedWorkspace ?? undefined,
        status: memoStatusFilter,
        q: memoSearch || undefined
      }),
      nomeApi.listHistory(historySearch || undefined),
      nomeApi.listDictionary(dictSearch || undefined),
      nomeApi.getUsageSummary(),
      nomeApi.getSettings(),
      nomeApi.listProfiles()
    ]);
    setWorkspaces(wsList);
    setMemos(memoList);
    setHistoryItems(histList);
    setDictionaryEntries(dictList);
    setUsageSummary(usage);
    setSettings(stg);
    setProfiles(profRes.profiles);
  }, [selectedWorkspace, memoStatusFilter, memoSearch, historySearch, dictSearch]);

  const refreshHardwareStatus = useCallback(async () => {
    const [perms, rawDevs, fnStatus] = await Promise.all([
      nomeApi.getPermissions(),
      nomeApi.listAudioDevices(),
      nomeApi.getFnWatcherStatus()
    ]);
    setPermissions(perms);
    setDevices(normalizeAudioDevices(rawDevs));
    setFnWatcherStatus(fnStatus);
    return perms;
  }, []);

  const handleRequestPermission = useCallback(
    async (pane: 'microphone' | 'accessibility'): Promise<PermissionStatus> => {
      const updated = await nomeApi.requestPermission(pane);
      setPermissions(updated);
      const [rawDevs, fnStatus] = await Promise.all([nomeApi.listAudioDevices(), nomeApi.getFnWatcherStatus()]);
      setDevices(normalizeAudioDevices(rawDevs));
      setFnWatcherStatus(fnStatus);
      return updated;
    },
    []
  );

  const handleRequestFnAccess = useCallback(async () => {
    const res = await nomeApi.requestFnAccess();
    setFnWatcherStatus(res.status);
    setPermissions(res.permissions);
    if (res.status.active) {
      showToast('Fn key monitor is active. Hold Fn anywhere to dictate.');
    } else {
      showToast('Enable Nome. Desktop in macOS Input Monitoring and Accessibility, then click Refresh.');
    }
    return res.status;
  }, [showToast]);

  const boot = useCallback(async () => {
    try {
      setLoading(true);
      const gwInfo = await nomeApi.init();
      const [health, perms, rawDevs, fnStatus] = await Promise.all([
        nomeApi.getHealth(),
        nomeApi.getPermissions(),
        nomeApi.listAudioDevices(),
        nomeApi.getFnWatcherStatus()
      ]);
      setBuildInfo({
        version: health.buildVersion || gwInfo.version,
        schemaVersion: health.schemaVersion,
        platform: gwInfo.platform,
        arch: gwInfo.arch
      });
      setPermissions(perms);
      setDevices(normalizeAudioDevices(rawDevs));
      setFnWatcherStatus(fnStatus);
      await refreshData();
      setBootError(null);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Failed to connect to local Nome gateway.');
    } finally {
      setLoading(false);
    }
  }, [refreshData]);

  useEffect(() => {
    void boot();
  }, [boot]);

  // Auto-refresh OS permissions & connected microphones when returning from System Settings or plugging in a mic
  useEffect(() => {
    if (loading || bootError) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState !== 'hidden') {
        void refreshHardwareStatus();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const mediaDevices = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    const onDeviceChange = () => void refreshHardwareStatus();
    mediaDevices?.addEventListener?.('devicechange', onDeviceChange);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      mediaDevices?.removeEventListener?.('devicechange', onDeviceChange);
    };
  }, [loading, bootError, refreshHardwareStatus]);

  useEffect(() => {
    if (!loading && !bootError && nav === 'settings') {
      void refreshHardwareStatus();
    }
  }, [nav, loading, bootError, refreshHardwareStatus]);

  useEffect(() => {
    if (!loading && !bootError) {
      void refreshData();
    }
  }, [selectedWorkspace, memoStatusFilter, memoSearch, historySearch, dictSearch]);

  // Listen to Electron tray navigation, Fn watcher status, and global dictation triggers (stable single subscription)
  useEffect(() => {
    if (!window.nomeDesktop) return;
    const unsubNav = window.nomeDesktop.onNavigate((target) => {
      clearToast();
      if (target === 'workspaces') {
        setActiveMemo(null);
        setNav('workspaces');
      } else if (target === 'settings') {
        setNav('settings');
      } else if (target === 'new-memo') {
        const ws = ipcActionsRef.current?.defaultWorkspace ?? 'weekly-team-sync';
        void ipcActionsRef.current?.createMemo(ws);
      }
    });
    const unsubFnStatus = window.nomeDesktop.onFnWatcherStatus((status) => {
      setFnWatcherStatus(status);
    });
    const unsubDict = window.nomeDesktop.onGlobalDictateTrigger((payload) => {
      const actions = ipcActionsRef.current;
      if (!actions) return;
      const state = actions.hudState;
      const isListening = state === 'Listening' || state === 'NearCap';
      const isExternal = payload.external ?? (payload.trigger === 'hotkey');

      switch (payload.trigger) {
        case 'fn_hold_start': {
          if (!isListening && state !== 'Processing' && !isStartingRef.current) {
            pendingReleaseRef.current = false;
            handsFreeRef.current = false;
            void actions.startDictation(isExternal, false);
          }
          break;
        }
        case 'fn_hold_end': {
          if (isStartingRef.current && !handsFreeRef.current) {
            pendingReleaseRef.current = true;
          } else if (isListening && !handsFreeRef.current) {
            void actions.finishDictation();
          }
          break;
        }
        case 'handsfree_lock': {
          handsFreeRef.current = true;
          pendingReleaseRef.current = false;
          if (isListening) {
            setHudMessage('Hands-free active (tap Fn or Esc to stop)');
          }
          break;
        }
        case 'handsfree_toggle': {
          if (isListening) {
            handsFreeRef.current = false;
            void actions.finishDictation();
          } else if (state !== 'Processing' && !isStartingRef.current) {
            handsFreeRef.current = true;
            pendingReleaseRef.current = false;
            void actions.startDictation(isExternal, true);
          }
          break;
        }
        case 'fn_tap': {
          if (isListening && handsFreeRef.current) {
            handsFreeRef.current = false;
            void actions.finishDictation();
          }
          break;
        }
        case 'escape': {
          if (isListening || state === 'Processing' || isStartingRef.current) {
            pendingReleaseRef.current = false;
            handsFreeRef.current = false;
            actions.cancelDictation();
          }
          break;
        }
        case 'hotkey':
        case 'tray':
        default: {
          if (isListening) {
            handsFreeRef.current = false;
            void actions.finishDictation();
          } else if (state !== 'Processing' && !isStartingRef.current) {
            handsFreeRef.current = true;
            pendingReleaseRef.current = false;
            void actions.startDictation(isExternal, true);
          }
          break;
        }
      }
    });
    return () => {
      unsubNav();
      unsubFnStatus();
      unsubDict();
    };
  }, [clearToast]);

  // Sync always-on-top non-focus-stealing system HUD window when dictating over external apps
  useEffect(() => {
    if (!window.nomeDesktop?.updateFloatingHud) return;
    void window.nomeDesktop.updateFloatingHud({
      state: hudState,
      message: hudMessage,
      elapsedSec,
      rmsLevel,
      external: externalTriggerRef.current
    });
  }, [hudState, hudMessage, elapsedSec, rmsLevel]);

  // Global Esc cancellation during active recording (U07)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (hudState === 'Listening' || hudState === 'NearCap' || hudState === 'Processing')) {
        cancelDictation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hudState]);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const clearHudAutoReset = () => {
    if (hudAutoClearTimerRef.current !== null) {
      window.clearTimeout(hudAutoClearTimerRef.current);
      hudAutoClearTimerRef.current = null;
    }
  };

  const scheduleExternalHudReset = (delayMs = 3600) => {
    clearHudAutoReset();
    hudAutoClearTimerRef.current = window.setTimeout(() => {
      hudAutoClearTimerRef.current = null;
      externalTriggerRef.current = false;
      setHudState('Ready');
      setHudMessage('Ready to dictate');
    }, delayMs);
  };

  const startDictation = async (fromExternalHotkey = false, handsFree = true) => {
    if (isStartingRef.current || hudState === 'Listening' || hudState === 'Processing') return;
    isStartingRef.current = true;
    handsFreeRef.current = handsFree;
    clearHudAutoReset();
    setRecovery(null);

    try {
      // DEF-201 / DEF-202: Run engine preflight (offline cloud, missing BYO key, voluntary soft cap) before opening mic
      const provider = settings?.provider ?? 'local';
      const preflight = await nomeApi.checkPreflight({
        provider,
        clientOffline: typeof navigator !== 'undefined' && navigator.onLine === false
      });
      if (!preflight.ok) {
        externalTriggerRef.current = fromExternalHotkey;
        setHudState(preflight.code === 'OFFLINE_CLOUD_PROVIDER' ? 'OfflineOrError' : 'Blocked');
        setHudMessage(preflight.message ?? 'Speech engine preflight blocked recording.');
        if (fromExternalHotkey) scheduleExternalHudReset(3600);
        return;
      }

      // DEF-203: Capture and lock TargetSnapshot at start when triggered externally
      externalTriggerRef.current = fromExternalHotkey;
      lockedTargetRef.current =
        fromExternalHotkey && window.nomeDesktop ? await window.nomeDesktop.captureTargetSnapshot() : null;
      const targetCheck = evaluatePreflightTarget(lockedTargetRef.current);
      if (!targetCheck.allowRecording) {
        setHudState('Blocked');
        setHudMessage(targetCheck.explanation ?? 'Secure field blocked.');
        if (fromExternalHotkey) scheduleExternalHudReset(3600);
        return;
      }

      // DEF-201: Capture real 16kHz PCM16 microphone audio when using live ASR providers
      if (provider !== 'local') {
        if (permissions.microphone !== 'granted') {
          const updatedPerms = await handleRequestPermission('microphone');
          if (updatedPerms.microphone !== 'granted') {
            setHudState('Blocked');
            setHudMessage('Allow Microphone in Settings to record live voice.');
            if (fromExternalHotkey) scheduleExternalHudReset(3600);
            return;
          }
        }
        const chosenMic = devices.find((d) => d.id === settings?.selectedMicId);
        const rec = new LiveMicRecorder();
        try {
          const started = await rec.start({
            deviceId: settings?.selectedMicId,
            deviceName: chosenMic?.name,
            onRms: (rms) => setRmsLevel(Math.min(1, rms * 5)),
            onDisconnected: (partialClip) => {
              stopTimer();
              void finishDictation(undefined, partialClip.pcm16Base64, true);
            }
          });
          recorderRef.current = started ? rec : null;
        } catch {
          setHudState('Blocked');
          setHudMessage('Microphone permission denied or unavailable.');
          if (fromExternalHotkey) scheduleExternalHudReset(3600);
          return;
        }
      }

      playSoundCue('start');
      setElapsedSec(0);
      setHudState('Listening');
      setHudMessage(
        handsFree ? 'Listening... (tap Fn or Esc to stop)' : `Listening... Release ${settings?.pushToTalkShortcut ?? 'Fn'} to insert`
      );
      recordingStartRef.current = Date.now();
      stopTimer();
      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - recordingStartRef.current) / 1000);
        setElapsedSec(sec);
        if (!recorderRef.current) {
          setRmsLevel(0.35 + ((sec * 17) % 10) * 0.06);
        }
        if (sec >= 300) {
          void finishDictation();
        } else if (sec >= 270) {
          setHudState('NearCap');
          setHudMessage(`Approaching 5 min cap (${300 - sec}s left)`);
        }
      }, 300);
    } finally {
      isStartingRef.current = false;
    }

    if (pendingReleaseRef.current && !handsFreeRef.current) {
      pendingReleaseRef.current = false;
      void finishDictation();
    }
  };

  const cancelDictation = () => {
    stopTimer();
    clearHudAutoReset();
    pendingReleaseRef.current = false;
    handsFreeRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current = null;
    lockedTargetRef.current = null;
    externalTriggerRef.current = false;
    setElapsedSec(0);
    setHudState('Ready');
    setHudMessage('Ready to dictate');
    showToast('Dictation cancelled.');
  };

  const finishDictation = async (overrideText?: string, overridePcm16Base64?: string, partial = false) => {
    stopTimer();
    clearHudAutoReset();
    pendingReleaseRef.current = false;
    handsFreeRef.current = false;
    const wasExternal = externalTriggerRef.current;

    let capturedBase64 = overridePcm16Base64;
    if (!capturedBase64 && recorderRef.current) {
      const clip = recorderRef.current.stop();
      recorderRef.current = null;
      capturedBase64 = clip.pcm16Base64;
    }

    const durationMs = Math.max(600, Date.now() - recordingStartRef.current);
    const provider = settings?.provider ?? 'local';
    setHudState('Processing');
    setHudMessage('Cleaning up text...');
    try {
      const result = await nomeApi.transcribe({
        simulatedTranscript: provider === 'local' ? overrideText ?? quickDraftText : undefined,
        pcm16Base64: capturedBase64,
        durationMs,
        mode: settings?.mode ?? 'clean',
        language: settings?.language ?? 'en',
        provider,
        targetApp: lockedTargetRef.current?.appName ?? 'Nome. Desktop'
      });

      await refreshData();

      // DEF-203: Fail-closed focus revalidation + safe Enter-free plain-text insert for external hotkey sessions
      if (
        wasExternal &&
        window.nomeDesktop &&
        result.deliveryEligibility === 'auto_insert' &&
        !partial
      ) {
        const currentTarget = await window.nomeDesktop.captureTargetSnapshot();
        const focusDecision = revalidateTargetForInsertion(lockedTargetRef.current, currentTarget);
        if (focusDecision.allowAutoInsert && currentTarget) {
          const insertRes = await window.nomeDesktop.insertPlainText(result.selectedText);
          if (insertRes.status === 'inserted') {
            playSoundCue('done');
            setHudState('Inserted');
            setHudMessage(`Inserted into ${currentTarget.appName}`);
            lockedTargetRef.current = null;
            scheduleExternalHudReset(2000);
            return;
          }
          setRecovery({
            sessionId: result.sessionId,
            reason: insertRes.status === 'ambiguous' ? 'AmbiguousPaste' : 'InsertFailed',
            headline: 'Direct insertion did not complete. Your text is held safely here.',
            explanation: insertRes.detail ?? 'Copy your text or save directly to a local Memo.',
            result,
            canRetryFromRam: false
          });
          setHudState('Ready');
          setHudMessage('Held in private Result Card');
          externalTriggerRef.current = false;
          void window.nomeDesktop.revealWindow();
          return;
        }
        setRecovery({
          sessionId: result.sessionId,
          reason: focusDecision.reason ?? 'FocusChanged',
          headline: focusDecision.headline ?? 'Focus moved while you were speaking.',
          explanation: focusDecision.explanation ?? 'Neither app was modified. Copy or save safely below.',
          result,
          canRetryFromRam: false
        });
        setHudState('Ready');
        setHudMessage('Held in private Result Card');
        externalTriggerRef.current = false;
        void window.nomeDesktop.revealWindow();
        return;
      }

      setHudState('Inserted');
      playSoundCue('done');
      setHudMessage(
        result.deliveryEligibility === 'review_required'
          ? 'Held for Critical Fact Review'
          : 'Text cleaned and ready'
      );

      setRecovery({
        sessionId: result.sessionId,
        reason: result.safetyFlags.length > 0 ? 'FactWarning' : partial ? 'LowConfidenceOrPartial' : 'NoTarget',
        headline:
          result.safetyFlags.length > 0
            ? 'Critical facts changed during cleanup. Review before copying.'
            : 'Dictation ready. Copy or save directly into a local Memo.',
        explanation:
          result.safetyFlags.length > 0
            ? result.safetyDetails.join(' ')
            : 'Toggle between Clean and Verbatim text, copy to clipboard, or archive straight to a Markdown Memo.',
        result,
        canRetryFromRam: false
      });

      if (wasExternal) {
        void window.nomeDesktop?.revealWindow();
      }

      scheduleExternalHudReset(2200);
    } catch (err) {
      setHudState('OfflineOrError');
      setHudMessage(err instanceof Error ? err.message : 'Speech engine error');
      if (wasExternal) scheduleExternalHudReset(3600);
    } finally {
      lockedTargetRef.current = null;
    }
  };

  // DEF-204 (U20): Opening a blank New Memo stays in memory until the user types or saves (0 blank files on disk)
  const handleCreateMemo = async (workspaceSlug: string, initialBody = '', initialTitle = '') => {
    if (!initialBody.trim() && !initialTitle.trim()) {
      const now = new Date().toISOString();
      setActiveMemo({
        id: '',
        type: 'memo',
        workspace: workspaceSlug,
        title: '',
        status: 'draft',
        meetingDate: now.slice(0, 10),
        meetingTime: '',
        meetingEndTime: '',
        location: '',
        leaderName: '',
        notetakerName: '',
        agenda: '',
        attendees: [],
        actionItems: [],
        includeLetter: false,
        letter: null,
        bodyMarkdown: '',
        version: 0,
        createdAt: now,
        updatedAt: now
      });
      setNav('workspaces');
      return;
    }

    const saved = await nomeApi.saveMemo({
      workspace: workspaceSlug,
      title: initialTitle || 'Voice Dictation Memo',
      status: 'draft',
      bodyMarkdown: initialBody
    });
    if (saved) {
      await refreshData();
      setActiveMemo(saved);
      setNav('workspaces');
      showToast(`Created local file ${saved.id}.md`);
    }
  };

  const handleSaveDictationToMemo = async (text: string, workspaceSlug = 'weekly-team-sync') => {
    const titleSnippet = deriveMemoTitleFromText(text, 60);
    await handleCreateMemo(workspaceSlug, text, titleSnippet);
    setRecovery(null);
  };

  const handleConfirmScopedDelete = async () => {
    if (!pendingDeleteScope) return;
    const scope = pendingDeleteScope;
    setPendingDeleteScope(null);
    const res = await nomeApi.deleteScopedData(scope);
    await refreshData();
    showToast(`Deleted ${res.deletedCount} item(s) from ${scope}.`);
  };

  const handleConfirmMemoDelete = async () => {
    if (!pendingDeleteMemo) return;
    const target = pendingDeleteMemo;
    setPendingDeleteMemo(null);
    await nomeApi.deleteMemo(target.id);
    setActiveMemo(null);
    await refreshData();
    showToast(`Deleted Memo ${target.id} and its local .md file.`);
  };

  ipcActionsRef.current = {
    hudState,
    defaultWorkspace: workspaces[0]?.slug ?? 'weekly-team-sync',
    startDictation,
    finishDictation,
    cancelDictation,
    createMemo: (slug: string) => handleCreateMemo(slug)
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F3] flex items-center justify-center p-6">
        <div className="nome-card p-8 text-center space-y-3">
          <img src={NOME_BRAND.logoPath} alt="Nome." className="h-10 mx-auto" />
          <p className="text-sm text-[#666666] font-mono">Starting local loopback workspace...</p>
        </div>
      </div>
    );
  }

  if (bootError || !settings) {
    return (
      <div className="min-h-screen bg-[#F8F7F3] flex items-center justify-center p-6">
        <div className="nome-card-active max-w-md p-6 space-y-4">
          <img src={NOME_BRAND.logoPath} alt="Nome." className="h-9" />
          <h1 className="text-lg font-black text-black">Local Gateway Unavailable</h1>
          <p className="text-sm text-[#666666]">{bootError ?? 'Could not load local settings.'}</p>
          <button type="button" onClick={() => void boot()} className="nome-btn-primary text-sm cursor-pointer">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!settings.onboardingCompleted) {
    return (
      <OnboardingFlow
        workspaceRoot={settings.workspaceRoot}
        permissions={permissions}
        devices={devices}
        selectedMicId={settings.selectedMicId}
        shortcutLabel={settings.pushToTalkShortcut}
        onPickFolder={async () => {
          if (!window.nomeDesktop) return;
          const res = await window.nomeDesktop.pickFolder();
          if (!res.canceled && res.url && res.token) {
            nomeApi.updateConnection({ url: res.url, token: res.token, workspaceRoot: res.workspaceRoot });
            await refreshData();
          }
        }}
        onRefreshPermissions={async () => {
          await refreshHardwareStatus();
        }}
        onRequestPermission={handleRequestPermission}
        onOpenSettings={async (pane) => {
          if (window.nomeDesktop) {
            await window.nomeDesktop.openOsSettings(pane);
            await refreshHardwareStatus();
          }
        }}
        onSelectMic={(id) => void nomeApi.updateSettings({ selectedMicId: id }).then(() => refreshData())}
        onPracticeDictate={async (sample) => {
          const r = await nomeApi.transcribe({
            simulatedTranscript: sample,
            mode: 'clean',
            language: 'en',
            provider: 'local',
            targetApp: 'Onboarding Practice'
          });
          await refreshData();
          return r.selectedText;
        }}
        onComplete={async () => {
          await nomeApi.updateSettings({ onboardingCompleted: true });
          await refreshData();
        }}
      />
    );
  }

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home size={16} /> },
    { id: 'workspaces', label: 'Workspaces & Memos', icon: <FolderKanban size={16} /> },
    { id: 'history', label: 'Dictation History', icon: <Clock size={16} /> },
    { id: 'dictionary', label: 'Personal Dictionary', icon: <BookOpen size={16} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={16} /> }
  ];

  return (
    <div className="min-h-screen bg-[#F8F7F3] flex text-black">
      {/* Left 252px Sticky Sidebar matching Figma Page 10 */}
      <aside className="w-[252px] shrink-0 sticky top-0 h-screen border-r border-[#D9D9D9] bg-[#F8F7F3] p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="px-1 pt-1">
            <img
              src={NOME_BRAND.logoPath}
              alt="Nome. official logo"
              className="h-9 w-auto object-contain"
            />
          </div>

          <nav aria-label="Main navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    clearToast();
                    setActiveMemo(null);
                    setNav(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-left whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border-[1.5px] border-black font-bold text-black'
                      : 'text-[#666666] font-medium hover:bg-white/60 hover:text-black'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Minimalist Bottom Action */}
        <div>
          <button
            type="button"
            onClick={() => void handleCreateMemo(workspaces[0]?.slug ?? 'weekly-team-sync')}
            className="nome-btn-dark w-full inline-flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            <Plus size={14} /> New Note
          </button>
        </div>
      </aside>

      {/* Main Fluid Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto px-8 py-7 space-y-6">
        {/* Active-Only Floating Recording HUD (Hidden when idle to keep interface serene) */}
        <RecordingHud
          state={hudState}
          message={hudMessage}
          elapsedSec={elapsedSec}
          rmsLevel={rmsLevel}
          shortcutLabel={settings.pushToTalkShortcut}
          onStop={() => void finishDictation()}
          onCancel={cancelDictation}
          onDismiss={() => {
            setHudState('Ready');
            setHudMessage('Ready to dictate');
          }}
          onSwitchLocal={() =>
            void nomeApi.updateSettings({ provider: 'local' }).then(() => {
              setHudState('Ready');
              setHudMessage('Ready to dictate');
              void refreshData();
            })
          }
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="nome-scale-enter rounded-xl border border-[#1B7A42] bg-[#E8F8EE] px-4 py-2.5 text-xs font-semibold text-[#1B7A42]"
          >
            {toast}
          </div>
        )}

        {recovery && (
          <ResultRecoveryCard
            recovery={recovery}
            workspaces={workspaces}
            onCopy={(txt) => {
              void nomeApi.copyText(txt);
              showToast('Copied dictated text to clipboard.');
            }}
            onSaveToMemo={(txt, ws) => void handleSaveDictationToMemo(txt, ws)}
            onDismiss={() => setRecovery(null)}
          />
        )}

        {/* Active View Switcher */}
        {nav === 'home' && (
          <div className="space-y-8 nome-view-enter">
            {/* Editorial Split Hero Card with 0%-Saturation Monochrome Studio Photography */}
            <section className="group nome-card-active overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-7 flex flex-col justify-center space-y-4">
                <h1 className="text-3xl sm:text-[34px] font-black tracking-tight text-black leading-[1.12]">
                  Hold {settings.pushToTalkShortcut} to Dictate into Any App.
                </h1>
                <p className="text-sm leading-relaxed text-[#666666] max-w-xl">
                  Speak naturally to write across your Mac, or turn any thought straight into a local Markdown note.
                </p>

                {/* Quick Local Dictation Input */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Practice or local dictation input"
                    value={quickDraftText}
                    onChange={(e) => setQuickDraftText(e.target.value)}
                    className="flex-1 min-w-[240px] min-h-[42px] rounded-full border border-[#8A8A87] bg-[#F8F7F3] px-4 text-xs text-black focus:border-black outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => (hudState === 'Listening' ? void finishDictation() : void startDictation(false))}
                    className="nome-btn-primary inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <Mic size={15} />
                    {hudState === 'Listening' ? 'Finish Dictation' : `Quick Dictate (${settings.pushToTalkShortcut})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCreateMemo(workspaces[0]?.slug ?? 'weekly-team-sync')}
                    className="nome-btn-dark inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <Plus size={15} /> New Memo
                  </button>
                  <button
                    type="button"
                    onClick={() => void window.nomeDesktop?.openFolder(settings.workspaceRoot)}
                    className="nome-btn-secondary inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <FolderOpen size={15} /> Open Folder
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[280px] border-t lg:border-t-0 lg:border-l border-[#E5E4DF] bg-[#EAE9E4] overflow-hidden">
                <img
                  src="brand/media/hero-desk-bw.jpg"
                  alt="Minimalist monochrome voice studio and notebook desk"
                  className="h-full w-full object-cover nome-bw-photo nome-bw-photo-zoom"
                />
                <img
                  src="brand/mascots/recording_bot.svg"
                  alt="Nome Recording Bot mascot"
                  className="absolute right-4 bottom-4 h-16 w-16 drop-shadow-sm nome-float-slow"
                />
              </div>
            </section>

            {/* Workspaces */}
            <section className="space-y-3">
              <h2 className="text-xl font-black tracking-tight text-black">
                Workspaces
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 nome-stagger">
                {workspaces.slice(0, 4).map((ws) => (
                  <button
                    key={ws.slug}
                    type="button"
                    onClick={() => {
                      setSelectedWorkspace(ws.slug);
                      setActiveMemo(null);
                      setNav('workspaces');
                    }}
                    style={{ backgroundColor: ws.bgHex }}
                    className="group nome-card-interactive text-left rounded-3xl border border-[#D9D9D9] p-5 hover:border-black cursor-pointer"
                  >
                    <img
                      src={ws.mascotFile}
                      alt={`${ws.name} mascot`}
                      className="h-12 w-auto mb-3 object-contain transition-transform duration-300 group-hover:-translate-y-1 group-hover:-rotate-2"
                    />
                    <div className="text-base font-extrabold text-black">{ws.name}</div>
                    <div className="text-xs text-[#666666] mt-0.5 line-clamp-1">{ws.description}</div>
                    <div className="mt-3 font-mono text-xs text-[#666666]">
                      {ws.memoCount} {ws.memoCount === 1 ? 'Memo' : 'Memos'}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Recent Memos */}
            <section className="space-y-3">
              <h2 className="text-xl font-black tracking-tight text-black">Recent Memos</h2>
              <div className="space-y-3 nome-stagger">
                {memos.slice(0, 3).map((memo) => (
                  <article
                    key={memo.id}
                    className="nome-card nome-card-interactive px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:border-black"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#666666]">{memo.id}</span>
                        <span className="font-mono text-xs text-[#737373]">
                          &bull; {memo.meetingDate || memo.updatedAt.slice(0, 10)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                            memo.status === 'completed'
                              ? 'bg-[#E8F8EE] text-[#1B7A42]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {memo.status === 'completed' ? 'Completed' : 'Draft'}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-black truncate">{memo.title}</h3>
                      <p className="text-xs text-[#666666] truncate">
                        Host: {memo.leaderName || 'You'} &bull; {memo.location || memo.workspace}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMemo(memo);
                        setNav('workspaces');
                      }}
                      className="nome-btn-secondary text-xs shrink-0 cursor-pointer"
                    >
                      Open Memo
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}

        {nav === 'workspaces' &&
          (activeMemo ? (
            <MemoEditorView
              memo={activeMemo}
              workspaces={workspaces}
              speechProvider={settings.provider}
              selectedMicId={settings.selectedMicId}
              selectedMicName={devices.find((d) => d.id === settings.selectedMicId)?.name}
              onEnsureMicPermission={async () => {
                if (permissions.microphone === 'granted') return true;
                const updated = await handleRequestPermission('microphone');
                return updated.microphone === 'granted';
              }}
              onSave={async (updated) => {
                const saved = await nomeApi.saveMemo(updated);
                await refreshData();
                if (saved) setActiveMemo(saved);
                return saved;
              }}
              onRequestDelete={(target) => setPendingDeleteMemo(target)}
              onExport={(id, fmt) => nomeApi.exportMemo(id, fmt)}
              onDictateIntoMemo={async (pcm16Base64?: string, durationMs?: number) => {
                const preflight = await nomeApi.checkPreflight({
                  provider: settings.provider,
                  clientOffline: typeof navigator !== 'undefined' && navigator.onLine === false
                });
                if (!preflight.ok) {
                  throw new Error(preflight.message ?? 'Speech engine preflight blocked recording.');
                }
                const r = await nomeApi.transcribe({
                  simulatedTranscript: settings.provider === 'local' ? quickDraftText : undefined,
                  pcm16Base64,
                  durationMs: durationMs ?? 1200,
                  mode: settings.mode,
                  language: settings.language,
                  provider: settings.provider,
                  targetApp: `Memo ${activeMemo.id || 'Draft'}`
                });
                playSoundCue('done');
                await refreshData();
                return r.selectedText;
              }}
              onBack={() => setActiveMemo(null)}
            />
          ) : (
            <WorkspacesView
              workspaces={workspaces}
              memos={memos}
              selectedWorkspace={selectedWorkspace}
              searchQuery={memoSearch}
              statusFilter={memoStatusFilter}
              onSelectWorkspace={setSelectedWorkspace}
              onSearchChange={setMemoSearch}
              onStatusFilterChange={setMemoStatusFilter}
              onOpenMemo={(m) => setActiveMemo(m)}
              onCreateMemo={(slug) => void handleCreateMemo(slug)}
              onCreateWorkspace={async (name, desc) => {
                await nomeApi.createWorkspace(name, desc, '#F4F4F3');
                await refreshData();
                showToast(`Created Workspace folder "${name}".`);
              }}
            />
          ))}

        {nav === 'history' && (
          <HistoryView
            items={historyItems}
            saveHistoryEnabled={settings.saveHistory}
            searchQuery={historySearch}
            onSearchChange={setHistorySearch}
            onToggleSaveHistory={async (enabled) => {
              await nomeApi.updateSettings({ saveHistory: enabled });
              await refreshData();
            }}
            onCopy={(txt) => {
              void nomeApi.copyText(txt);
              showToast('Copied text to clipboard.');
            }}
            onSaveToMemo={(txt) => void handleSaveDictationToMemo(txt)}
            onDeleteItem={async (id) => {
              await nomeApi.deleteHistoryItem(id);
              await refreshData();
            }}
            onRequestClearAll={() => setPendingDeleteScope('history')}
          />
        )}

        {nav === 'dictionary' && (
          <DictionaryView
            entries={dictionaryEntries}
            searchQuery={dictSearch}
            onSearchChange={setDictSearch}
            onAddTerm={async (term, locale, notes) => {
              clearToast();
              await nomeApi.addDictionaryTerm(term, locale, notes);
              await refreshData();
              showToast(`Added "${term.trim()}" to Personal Dictionary.`);
            }}
            onDeleteTerm={async (id) => {
              await nomeApi.deleteDictionaryTerm(id);
              await refreshData();
            }}
            onExportDictionary={async () => {
              const res = await nomeApi.exportScopedData('dictionary');
              return res.filePath;
            }}
          />
        )}

        {nav === 'settings' && (
          <SettingsView
            settings={settings}
            permissions={permissions}
            fnWatcherStatus={fnWatcherStatus}
            devices={devices}
            usageSummary={usageSummary}
            buildVersion={buildInfo.version}
            schemaVersion={buildInfo.schemaVersion}
            platform={buildInfo.platform}
            arch={buildInfo.arch}
            profiles={profiles}
            onRequestFnAccess={handleRequestFnAccess}
            onCreateProfile={async (name) => {
              await nomeApi.createProfile(name);
              await refreshData();
              showToast(`Created isolated local profile "${name}". Click it to switch.`);
            }}
            onSwitchProfile={async (profileId, workspaceRoot) => {
              const switched = await nomeApi.switchProfile(profileId, workspaceRoot);
              setActiveMemo(null);
              setSelectedWorkspace(null);
              await refreshData();
              showToast(`Switched to isolated profile "${switched.activeProfileId}" (${switched.workspaceRoot}).`);
            }}
            onToggleLaunchAtLogin={async (enabled) => {
              if (window.nomeDesktop) {
                await window.nomeDesktop.setLaunchAtLogin(enabled);
              }
              const res = await nomeApi.updateSettings({ launchAtLogin: enabled });
              setSettings(res.settings);
              await refreshData();
              showToast(enabled ? 'Enabled Launch at Login.' : 'Disabled Launch at Login.');
            }}
            onUpdateSettings={async (patch) => {
              const res = await nomeApi.updateSettings(patch);
              setSettings(res.settings);
              if (
                (patch.provider !== undefined || patch.softCapMinutes !== undefined) &&
                (hudState === 'Blocked' || hudState === 'OfflineOrError')
              ) {
                setHudState('Ready');
                setHudMessage('Ready to dictate');
              }
              if (
                window.nomeDesktop &&
                !res.shortcutError &&
                (patch.pushToTalkShortcut !== undefined || patch.handsFreeShortcut !== undefined)
              ) {
                await window.nomeDesktop.syncShortcuts(
                  res.settings.pushToTalkShortcut,
                  res.settings.handsFreeShortcut
                );
              }
              await refreshData();
              return res.shortcutError;
            }}
            onSaveProviderKey={async (provider: SpeechProviderId, key: string) => {
              if (window.nomeDesktop) {
                await window.nomeDesktop.saveProviderKey(provider, key);
                if (hudState === 'Blocked' || hudState === 'OfflineOrError') {
                  setHudState('Ready');
                  setHudMessage('Ready to dictate');
                }
                await refreshData();
              }
            }}
            onClearProviderKey={async (provider: SpeechProviderId) => {
              if (window.nomeDesktop) {
                await window.nomeDesktop.clearProviderKey(provider);
                await refreshData();
              }
            }}
            onPickFolder={async () => {
              if (!window.nomeDesktop) return;
              const res = await window.nomeDesktop.pickFolder();
              if (!res.canceled && res.url && res.token) {
                nomeApi.updateConnection({ url: res.url, token: res.token, workspaceRoot: res.workspaceRoot });
                await refreshData();
                showToast(`Switched local folder to ${res.workspaceRoot}`);
              }
            }}
            onOpenFolder={async () => {
              await window.nomeDesktop?.openFolder(settings.workspaceRoot);
            }}
            onRequestPermission={handleRequestPermission}
            onRefreshHardware={async () => {
              await refreshHardwareStatus();
              showToast('Refreshed microphone devices and OS permissions.');
            }}
            onOpenOsSettings={async (pane) => {
              await window.nomeDesktop?.openOsSettings(pane);
              await refreshHardwareStatus();
            }}
            onExportData={async (scope) => {
              const res = await nomeApi.exportScopedData(scope);
              return res.filePath;
            }}
            onRequestScopedDelete={(scope) => setPendingDeleteScope(scope)}
            onPreviewDiagnostics={async () => {
              const bundle = await nomeApi.getDiagnostics();
              return JSON.stringify(bundle, null, 2);
            }}
          />
        )}
      </main>

      <ConfirmModal
        open={pendingDeleteScope !== null}
        title={
          pendingDeleteScope === 'history'
            ? 'Delete Local Dictation History?'
            : pendingDeleteScope === 'dictionary'
              ? 'Delete Personal Dictionary?'
              : 'Delete Local Memos?'
        }
        description={
          pendingDeleteScope === 'history'
            ? `Permanently deletes ${historyItems.length} History row(s) and their search index. Your local .md Memo files stay completely untouched.`
            : pendingDeleteScope === 'dictionary'
              ? `Permanently deletes ${dictionaryEntries.length} saved Personal Dictionary term(s). Your local .md Memo files stay untouched.`
              : 'Permanently deletes local .md Memo files and their search index.'
        }
        confirmLabel="Delete Permanently"
        danger
        onConfirm={() => void handleConfirmScopedDelete()}
        onCancel={() => setPendingDeleteScope(null)}
      />

      <ConfirmModal
        open={pendingDeleteMemo !== null}
        title={`Delete Memo ${pendingDeleteMemo?.id ?? ''}?`}
        description={`Permanently deletes "${pendingDeleteMemo?.title || 'this Memo'}" and its local .md file from your computer.`}
        confirmLabel="Delete Local .md"
        danger
        onConfirm={() => void handleConfirmMemoDelete()}
        onCancel={() => setPendingDeleteMemo(null)}
      />
    </div>
  );
};
