import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  Download,
  FileCode2,
  FileText,
  Image as ImageIcon,
  ListTodo,
  Mic,
  Plus,
  SlidersHorizontal,
  Square,
  Trash2
} from 'lucide-react';
import type { ActionItem, LetterheadFields, MemoDocument, WorkspaceSummary } from '../../../shared/types';
import { LiveMicRecorder } from '../lib/audioCapture';

interface MemoEditorViewProps {
  memo: MemoDocument;
  workspaces: WorkspaceSummary[];
  speechProvider: string;
  selectedMicId: string;
  selectedMicName?: string;
  onEnsureMicPermission: () => Promise<boolean>;
  onSave: (updated: MemoDocument) => Promise<MemoDocument | null>;
  onRequestDelete: (memo: MemoDocument) => void;
  onExport: (id: string, format: 'md' | 'html') => Promise<{ filePath: string }>;
  onDictateIntoMemo: (pcm16Base64?: string, durationMs?: number) => Promise<string | null>;
  onBack: () => void;
}

const EMPTY_LETTER: LetterheadFields = {
  documentNumber: '',
  subject: '',
  letterDate: new Date().toISOString().slice(0, 10),
  recipient: '',
  openingParagraph: '',
  signatoryName: '',
  signatoryTitle: '',
  signatoryRank: ''
};

const BW_COVERS = [
  { id: 'paper', label: 'Paper & Light', src: 'brand/media/note-cover-paper-bw.jpg' },
  { id: 'desk', label: 'Studio Desk', src: 'brand/media/hero-desk-bw.jpg' },
  { id: 'acoustics', label: 'Acoustic Studio', src: 'brand/media/voice-acoustics-bw.jpg' }
];

export const MemoEditorView: React.FC<MemoEditorViewProps> = ({
  memo,
  workspaces,
  speechProvider,
  selectedMicId,
  selectedMicName,
  onEnsureMicPermission,
  onSave,
  onRequestDelete,
  onExport,
  onDictateIntoMemo,
  onBack
}) => {
  const [draft, setDraft] = useState<MemoDocument>(memo);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [newTask, setNewTask] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newDue, setNewDue] = useState('');
  const [dictating, setDictating] = useState(false);
  const [recordingLive, setRecordingLive] = useState(false);

  // Minimalist Notion + original Nome web progressive disclosure toggles
  const [showCover, setShowCover] = useState(true);
  const [coverIndex, setCoverIndex] = useState(0);
  const [showProperties, setShowProperties] = useState(
    Boolean(memo.id && (memo.location || memo.leaderName || memo.meetingTime))
  );
  const [showActionItems, setShowActionItems] = useState(Boolean(memo.actionItems.length > 0));

  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const recorderRef = useRef<LiveMicRecorder | null>(null);
  const saveQueueRef = useRef<Promise<MemoDocument | null>>(Promise.resolve(null));
  const latestSavedIdRef = useRef<string>(memo.id);

  useEffect(() => {
    setDraft(memo);
    latestSavedIdRef.current = memo.id;
    setErrorMsg(null);
    setSaveState('saved');
    setShowProperties(Boolean(memo.id && (memo.location || memo.leaderName || memo.meetingTime)));
    setShowActionItems(Boolean(memo.actionItems.length > 0));
    if (!memo.id) {
      window.setTimeout(() => titleRef.current?.focus(), 60);
    }
  }, [memo.id]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.title, memo.id]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  const wsInfo = workspaces.find((w) => w.slug === draft.workspace);
  const activeCover = BW_COVERS[coverIndex % BW_COVERS.length];

  const persist = (next: MemoDocument): Promise<MemoDocument | null> => {
    const run = saveQueueRef.current.then(async () => {
      const effectiveId = next.id || latestSavedIdRef.current;
      const candidate = effectiveId ? { ...next, id: effectiveId } : next;
      if (
        !candidate.id &&
        !candidate.title.trim() &&
        !candidate.bodyMarkdown.trim() &&
        candidate.actionItems.length === 0
      ) {
        return null;
      }
      setSaveState('saving');
      setErrorMsg(null);
      try {
        const saved = await onSave(candidate);
        if (saved) {
          latestSavedIdRef.current = saved.id;
          setDraft(saved);
        }
        setSaveState('saved');
        return saved;
      } catch (err) {
        setSaveState('error');
        setErrorMsg(err instanceof Error ? err.message : 'Failed to save local .md file.');
        return null;
      }
    });
    saveQueueRef.current = run.catch(() => null);
    return run;
  };

  const insertDictatedText = async (dictated: string | null) => {
    if (!dictated) return;
    const el = bodyRef.current;
    const isFocused = Boolean(el && document.activeElement === el);
    const start = isFocused ? (el!.selectionStart ?? draft.bodyMarkdown.length) : draft.bodyMarkdown.length;
    const end = isFocused ? (el!.selectionEnd ?? draft.bodyMarkdown.length) : draft.bodyMarkdown.length;
    const before = draft.bodyMarkdown.slice(0, start);
    const after = draft.bodyMarkdown.slice(end);
    const leadSpacer = before.length > 0 && !/\s$/.test(before) ? ' ' : '';
    const trailSpacer = after.length > 0 && !/^\s/.test(after) ? ' ' : '';
    const nextBody = `${before}${leadSpacer}${dictated}${trailSpacer}${after}`;
    const next = { ...draft, bodyMarkdown: nextBody };
    setDraft(next);
    await persist(next);
  };

  const handleDictateClick = async () => {
    setErrorMsg(null);
    if (speechProvider !== 'local') {
      if (recordingLive && recorderRef.current) {
        const clip = recorderRef.current.stop();
        recorderRef.current = null;
        setRecordingLive(false);
        setDictating(true);
        try {
          const dictated = await onDictateIntoMemo(clip.pcm16Base64, clip.durationMs);
          await insertDictatedText(dictated);
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Speech transcription failed.');
        } finally {
          setDictating(false);
        }
        return;
      }

      const granted = await onEnsureMicPermission();
      if (!granted) {
        setErrorMsg('Microphone permission is required for live dictation. Allow Microphone in Settings.');
        return;
      }
      const rec = new LiveMicRecorder();
      try {
        const started = await rec.start({
          deviceId: selectedMicId,
          deviceName: selectedMicName,
          onDisconnected: () => {
            recorderRef.current = null;
            setRecordingLive(false);
            setErrorMsg('Microphone disconnected while recording into Memo.');
          }
        });
        if (!started) {
          setErrorMsg('Microphone capture is unavailable in this environment.');
          return;
        }
        recorderRef.current = rec;
        setRecordingLive(true);
      } catch {
        rec.cancel();
        setErrorMsg('Could not open microphone. Verify macOS Privacy & Security -> Microphone.');
      }
      return;
    }

    setDictating(true);
    try {
      const dictated = await onDictateIntoMemo();
      await insertDictatedText(dictated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Dictation failed.');
    } finally {
      setDictating(false);
    }
  };

  const handleBack = async () => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setRecordingLive(false);
    if (draft.id || draft.title.trim() || draft.bodyMarkdown.trim() || draft.actionItems.length > 0) {
      await persist(draft);
    }
    onBack();
  };

  const addActionItem = async () => {
    if (!newTask.trim()) return;
    const item: ActionItem = {
      id: `act_${Date.now()}`,
      task: newTask.trim(),
      owner: newOwner.trim() || 'Unassigned',
      dueDate: newDue.trim(),
      done: false
    };
    const next = { ...draft, actionItems: [...draft.actionItems, item] };
    setDraft(next);
    setNewTask('');
    setNewOwner('');
    setNewDue('');
    await persist(next);
  };

  const toggleActionItem = async (id: string) => {
    const next = {
      ...draft,
      actionItems: draft.actionItems.map((a) => (a.id === id ? { ...a, done: !a.done } : a))
    };
    setDraft(next);
    await persist(next);
  };

  const removeActionItem = async (id: string) => {
    const next = { ...draft, actionItems: draft.actionItems.filter((a) => a.id !== id) };
    setDraft(next);
    await persist(next);
  };

  const handleExport = async (format: 'md' | 'html') => {
    setErrorMsg(null);
    try {
      const saved = await persist(draft);
      const targetId = saved?.id ?? draft.id;
      if (!targetId) {
        setErrorMsg('Type a title or note content before exporting this Memo.');
        return;
      }
      const res = await onExport(targetId, format);
      setExportNotice(`Exported ${format.toUpperCase()} to ${res.filePath}`);
      setTimeout(() => setExportNotice(null), 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const updateLetter = (patch: Partial<LetterheadFields>) => {
    setDraft((prev) => ({
      ...prev,
      letter: { ...(prev.letter ?? EMPTY_LETTER), ...patch }
    }));
  };

  const hasContent = Boolean(draft.id || draft.title.trim() || draft.bodyMarkdown.trim());

  return (
    <div className="nome-view-enter pb-16">
      {/* Quiet Minimalist Top Breadcrumb & Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5E4DF]">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => void handleBack()}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} /> Back
          </button>

          <span className="text-[#D9D9D9]">/</span>

          <select
            aria-label="Workspace Folder"
            value={draft.workspace}
            onChange={(e) => {
              const next = { ...draft, workspace: e.target.value };
              setDraft(next);
              void persist(next);
            }}
            style={{ backgroundColor: wsInfo?.bgHex ?? '#F0EEFF' }}
            className="rounded-full px-3 py-1 text-xs font-semibold text-black border border-transparent hover:border-black/20 outline-none cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws.slug} value={ws.slug}>
                {ws.name}
              </option>
            ))}
          </select>

          <span className="font-mono text-[11px] text-[#737373] truncate">
            {saveState === 'saving'
              ? 'Saving...'
              : saveState === 'error'
                ? 'Save failed'
                : draft.id
                  ? `Saved • ${draft.id}`
                  : 'Unsaved blank draft'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDictateClick()}
            disabled={dictating}
            className="nome-btn-primary inline-flex items-center gap-1.5 text-xs min-h-[36px] px-4 cursor-pointer"
          >
            <Mic size={13} className={recordingLive ? 'animate-pulse' : ''} />
            {recordingLive ? 'Stop & Insert Speech' : dictating ? 'Transcribing...' : 'Dictate into Memo'}
          </button>
          <button
            type="button"
            onClick={() => void persist(draft)}
            className="nome-btn-dark text-xs min-h-[36px] px-4 cursor-pointer"
          >
            Save Now
          </button>
          <button
            type="button"
            onClick={() => void handleExport('md')}
            className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs min-h-[36px] px-3.5 cursor-pointer"
          >
            <Download size={13} /> Export .md
          </button>
          <button
            type="button"
            onClick={() => void handleExport('html')}
            disabled={!hasContent}
            title="Export Printable HTML / Letterhead"
            className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs min-h-[36px] px-3.5 cursor-pointer disabled:opacity-45"
          >
            <FileCode2 size={13} /> Export HTML
          </button>
          {draft.id && (
            <button
              type="button"
              onClick={() => onRequestDelete(draft)}
              aria-label="Delete Local Memo (.md)"
              title="Delete Local Memo (.md)"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D9D9D9] bg-white text-[#C93227] hover:bg-[#FEE2E2] hover:border-[#C93227] transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Centered Serene Notion + Original Nome Web Document Canvas */}
      <div className="max-w-3xl mx-auto pt-6 space-y-6">
        {errorMsg && (
          <div
            role="alert"
            className="nome-scale-enter rounded-xl border border-[#C93227] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B] font-medium"
          >
            {errorMsg}
          </div>
        )}

        {exportNotice && (
          <div
            role="status"
            className="nome-scale-enter rounded-xl border border-[#1B7A42] bg-[#E8F8EE] px-4 py-3 text-xs font-mono text-[#1B7A42]"
          >
            {exportNotice}
          </div>
        )}

        {/* Notion-style Monochrome 0%-Saturation Brand Cover Strip */}
        {showCover && (
          <div className="group relative h-40 sm:h-44 w-full overflow-hidden rounded-2xl border border-[#E5E4DF] bg-[#EAE9E4] nome-scale-enter">
            <img
              src={activeCover.src}
              alt={`${activeCover.label} monochrome cover`}
              className="h-full w-full object-cover nome-bw-photo nome-bw-photo-zoom"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-60 pointer-events-none" />
            <div className="absolute right-3 bottom-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
              <button
                type="button"
                onClick={() => setCoverIndex((i) => (i + 1) % BW_COVERS.length)}
                className="rounded-full bg-white/90 backdrop-blur px-3 py-1 text-[11px] font-semibold text-black hover:bg-white cursor-pointer"
              >
                Change cover
              </button>
              <button
                type="button"
                onClick={() => setShowCover(false)}
                className="rounded-full bg-black/75 backdrop-blur px-3 py-1 text-[11px] font-semibold text-white hover:bg-black cursor-pointer"
              >
                Hide
              </button>
            </div>
          </div>
        )}

        {/* Notion-style Subtle Quick-Add Affordances Row */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#737373]">
          {!showCover && (
            <button
              type="button"
              onClick={() => setShowCover(true)}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 hover:bg-black/5 hover:text-black transition-colors cursor-pointer"
            >
              <ImageIcon size={13} /> Add cover
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowProperties((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
              showProperties ? 'bg-black text-white font-semibold' : 'hover:bg-black/5 hover:text-black'
            }`}
          >
            <SlidersHorizontal size={12} /> {showProperties ? 'Properties' : '+ Properties'}
          </button>
          <button
            type="button"
            onClick={() => setShowActionItems((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
              showActionItems ? 'bg-black text-white font-semibold' : 'hover:bg-black/5 hover:text-black'
            }`}
          >
            <ListTodo size={13} />
            {draft.actionItems.length > 0 ? `Action Items (${draft.actionItems.length})` : '+ Action Items'}
          </button>
          <label
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
              draft.includeLetter ? 'bg-[#FEF6EC] text-[#C93227] font-semibold border border-[#E6C7A8]' : 'hover:bg-black/5 hover:text-black'
            }`}
          >
            <input
              type="checkbox"
              checked={draft.includeLetter}
              onChange={(e) => {
                const enabled = e.target.checked;
                const next: MemoDocument = {
                  ...draft,
                  includeLetter: enabled,
                  letter: enabled ? draft.letter ?? { ...EMPTY_LETTER } : null
                };
                setDraft(next);
                if (!enabled && draft.id) {
                  void persist(next);
                }
              }}
              className="sr-only"
            />
            <FileText size={12} />
            <span>Include Official Letterhead</span>
          </label>
          <div className="ml-auto flex items-center gap-2">
            <select
              aria-label="Memo Status"
              value={draft.status}
              onChange={(e) => {
                const next: MemoDocument = {
                  ...draft,
                  status: e.target.value === 'completed' ? 'completed' : 'draft'
                };
                setDraft(next);
                void persist(next);
              }}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold outline-none cursor-pointer ${
                draft.status === 'completed'
                  ? 'bg-[#E8F8EE] text-[#1B7A42]'
                  : 'bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Giant Borderless Wrapping Title (Original Nome Web + Notion Minimalism) */}
        <div className="space-y-1.5">
          <textarea
            ref={titleRef}
            rows={1}
            aria-label="Memo Title"
            value={draft.title}
            onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value.replace(/\r?\n/g, ' ') }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                bodyRef.current?.focus();
              }
            }}
            onBlur={() => void persist(draft)}
            placeholder="Untitled Note..."
            className="nome-borderless-input w-full overflow-hidden resize-none text-3xl sm:text-[40px] font-black tracking-tight text-black bg-transparent border-none outline-none placeholder:text-black/25 caret-[#FF5347] leading-[1.15]"
          />
          {!draft.id && !draft.bodyMarkdown && (
            <p className="text-xs text-black/40">
              Press Enter to start writing below, or click Dictate into Memo.
            </p>
          )}
        </div>

        {/* Progressive Disclosure 1: Original Nome Web Inline Hairline Properties */}
        {showProperties && (
          <div className="nome-scale-enter border-y border-[#E5E4DF] py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <label className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-black/45">
                <Calendar size={11} /> Date
              </span>
              <input
                value={draft.meetingDate}
                onChange={(e) => setDraft((prev) => ({ ...prev, meetingDate: e.target.value }))}
                onBlur={() => void persist(draft)}
                placeholder="YYYY-MM-DD"
                className="w-full border-b border-[#D9D9D9] bg-transparent py-1.5 font-mono text-sm text-black focus:border-black outline-none transition-colors"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-black/45">Start Time</span>
              <input
                value={draft.meetingTime}
                onChange={(e) => setDraft((prev) => ({ ...prev, meetingTime: e.target.value }))}
                onBlur={() => void persist(draft)}
                placeholder="09:00"
                className="w-full border-b border-[#D9D9D9] bg-transparent py-1.5 font-mono text-sm text-black focus:border-black outline-none transition-colors"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-black/45">Location / Link</span>
              <input
                value={draft.location}
                onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                onBlur={() => void persist(draft)}
                placeholder="Studio, boardroom, or video call..."
                className="w-full border-b border-[#D9D9D9] bg-transparent py-1.5 text-sm text-black focus:border-black outline-none transition-colors"
              />
            </label>
            <label className="space-y-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-black/45">Host / Chair</span>
              <input
                value={draft.leaderName}
                onChange={(e) => setDraft((prev) => ({ ...prev, leaderName: e.target.value }))}
                onBlur={() => void persist(draft)}
                placeholder="Facilitator name..."
                className="w-full border-b border-[#D9D9D9] bg-transparent py-1.5 text-sm text-black focus:border-black outline-none transition-colors"
              />
            </label>
          </div>
        )}

        {/* Progressive Disclosure 2: Official Letterhead Inline Fields */}
        {draft.includeLetter && (
          <div className="nome-scale-enter rounded-2xl border border-[#E6C7A8] bg-[#FEF6EC]/80 p-5 space-y-4">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C93227]">
              Official Letterhead Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
              <input
                aria-label="Document Number"
                value={draft.letter?.documentNumber ?? ''}
                onChange={(e) => updateLetter({ documentNumber: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Document No. (e.g. 014/QA-OPS/2026)"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 font-mono text-black focus:border-black outline-none"
              />
              <input
                aria-label="Letter Date YYYY-MM-DD"
                value={draft.letter?.letterDate ?? ''}
                onChange={(e) => updateLetter({ letterDate: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Letter Date (YYYY-MM-DD)"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 font-mono text-black focus:border-black outline-none"
              />
              <input
                aria-label="Letter Subject"
                value={draft.letter?.subject ?? ''}
                onChange={(e) => updateLetter({ subject: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Subject"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 text-black focus:border-black outline-none"
              />
              <input
                aria-label="Recipient"
                value={draft.letter?.recipient ?? ''}
                onChange={(e) => updateLetter({ recipient: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Recipient"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 text-black focus:border-black outline-none"
              />
              <input
                aria-label="Signatory Name"
                value={draft.letter?.signatoryName ?? ''}
                onChange={(e) => updateLetter({ signatoryName: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Signatory Name"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 text-black focus:border-black outline-none"
              />
              <input
                aria-label="Signatory Title"
                value={draft.letter?.signatoryTitle ?? ''}
                onChange={(e) => updateLetter({ signatoryTitle: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Signatory Title"
                className="w-full border-b border-[#D9C4AE] bg-transparent py-1.5 text-black focus:border-black outline-none"
              />
            </div>
          </div>
        )}

        {/* Distraction-Free Borderless Notion Writing Canvas */}
        <div className="border-t border-[#E5E4DF] pt-5">
          <textarea
            ref={bodyRef}
            aria-label="Memo Markdown Body"
            value={draft.bodyMarkdown}
            onChange={(e) => setDraft((prev) => ({ ...prev, bodyMarkdown: e.target.value }))}
            onBlur={() => void persist(draft)}
            rows={12}
            placeholder="Start writing in Markdown, or click Dictate into Memo to speak your notes naturally..."
            className="nome-borderless-input w-full min-h-[280px] bg-transparent border-none outline-none text-[15px] leading-[1.8] text-black placeholder:text-black/35 caret-[#FF5347] resize-y"
          />
        </div>

        {/* Progressive Disclosure 3: Minimalist Notion-Style Inline Action Items */}
        {showActionItems && (
          <div className="nome-scale-enter border-t border-[#E5E4DF] pt-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black/50">Action Items &amp; Owners</h3>

            {draft.actionItems.length > 0 && (
              <ul className="space-y-1.5">
                {draft.actionItems.map((item) => (
                  <li
                    key={item.id}
                    className="group flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 hover:bg-white/80 transition-colors text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleActionItem(item.id)}
                      className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare size={16} className="text-[#1B7A42] shrink-0 transition-transform scale-105" />
                      ) : (
                        <Square size={16} className="text-[#8A8A87] shrink-0" />
                      )}
                      <span
                        className={`transition-colors ${
                          item.done ? 'line-through text-[#737373]' : 'text-black font-medium'
                        }`}
                      >
                        {item.task}
                      </span>
                    </button>
                    <span className="font-mono text-xs text-[#737373] shrink-0">
                      {item.owner} {item.dueDate ? `• ${item.dueDate}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeActionItem(item.id)}
                      aria-label={`Remove task ${item.task}`}
                      className="text-[#C93227] opacity-70 group-hover:opacity-100 hover:underline text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
              <input
                aria-label="New action item task"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void addActionItem();
                  }
                }}
                placeholder="Add a follow-up to-do..."
                className="sm:col-span-6 border-b border-[#D9D9D9] bg-transparent py-2 text-xs text-black focus:border-black outline-none"
              />
              <input
                aria-label="Action item owner"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="Owner"
                className="sm:col-span-2 border-b border-[#D9D9D9] bg-transparent py-2 text-xs text-black focus:border-black outline-none"
              />
              <input
                aria-label="Action item due date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="sm:col-span-2 border-b border-[#D9D9D9] bg-transparent py-2 text-xs font-mono text-black focus:border-black outline-none"
              />
              <button
                type="button"
                onClick={() => void addActionItem()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-full bg-black text-white text-xs font-bold min-h-[34px] hover:bg-[#262625] active:scale-95 transition-transform cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
