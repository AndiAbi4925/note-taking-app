import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckSquare, Download, FileCode2, Mic, Plus, Square, Trash2 } from 'lucide-react';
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
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const recorderRef = useRef<LiveMicRecorder | null>(null);
  const saveQueueRef = useRef<Promise<MemoDocument | null>>(Promise.resolve(null));
  const latestSavedIdRef = useRef<string>(memo.id);

  useEffect(() => {
    setDraft(memo);
    latestSavedIdRef.current = memo.id;
    setErrorMsg(null);
    setSaveState('saved');
  }, [memo.id]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  const wsInfo = workspaces.find((w) => w.slug === draft.workspace);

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

    // When using live ASR providers (Local Whisper HTTP or BYO cloud keys), record real microphone audio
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

    // Local keyless engine: run clean dictation immediately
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

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="nome-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => void handleBack()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#666666] hover:text-black cursor-pointer"
          >
            <ArrowLeft size={16} /> Back
          </button>
          <span
            style={{ backgroundColor: wsInfo?.bgHex ?? '#F0EEFF' }}
            className="rounded-full px-3 py-1 font-mono text-xs font-semibold text-black"
          >
            {wsInfo?.name ?? draft.workspace}
          </span>
          <span className="truncate font-mono text-xs text-[#1B7A42]">
            {saveState === 'saving'
              ? 'Saving local .md...'
              : saveState === 'error'
                ? 'Save needs attention'
                : draft.id
                  ? `Saved locally: ${draft.filePath ?? `${draft.workspace}/${draft.id}.md`}`
                  : 'Unsaved blank draft (writes .md once you type or save)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleDictateClick()}
            disabled={dictating}
            className="nome-btn-primary inline-flex items-center gap-2 text-xs cursor-pointer"
          >
            <Mic size={14} />
            {recordingLive ? 'Stop & Insert Speech' : dictating ? 'Transcribing...' : 'Dictate into Memo'}
          </button>
          <button
            type="button"
            onClick={() => persist(draft)}
            className="nome-btn-dark text-xs cursor-pointer"
          >
            Save Now
          </button>
          <button
            type="button"
            onClick={() => handleExport('md')}
            className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <Download size={14} /> Export .md
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-[#C93227] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B] font-medium">
          {errorMsg}
        </div>
      )}

      {exportNotice && (
        <div role="status" className="rounded-xl border border-[#1B7A42] bg-[#E8F8EE] px-4 py-3 text-xs font-mono text-[#1B7A42]">
          {exportNotice}
        </div>
      )}

      {/* Main 2-Column Memo Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left 2 cols: Document Body + Action Items */}
        <div className="lg:col-span-2 nome-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold tracking-wider text-[#C93227]">
              {draft.id || 'NEW DRAFT'} &bull; {draft.workspace.toUpperCase()}
            </span>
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
              className="rounded-full border border-[#8A8A87] bg-white px-3 py-1 text-xs font-semibold text-black"
            >
              <option value="draft">Draft</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <input
            aria-label="Memo Title"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            onBlur={() => void persist(draft)}
            placeholder="Write a title or dictate directly..."
            className="w-full text-2xl font-black tracking-tight text-black bg-transparent border-b border-transparent focus:border-[#8A8A87] pb-1 outline-none"
          />

          <textarea
            ref={bodyRef}
            aria-label="Memo Markdown Body"
            value={draft.bodyMarkdown}
            onChange={(e) => setDraft({ ...draft, bodyMarkdown: e.target.value })}
            onBlur={() => void persist(draft)}
            rows={11}
            placeholder="Type Markdown notes or click Dictate into Memo to append clean speech at your cursor..."
            className="w-full rounded-xl border border-[#D9D9D9] bg-[#FAFAFA] p-4 text-sm leading-relaxed text-black focus:border-black outline-none resize-y"
          />

          {/* Action Items Checklist */}
          <div className="rounded-2xl border border-[#D9D9D9] bg-[#F8F7F3] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-black">Action Items &amp; Owners</h3>

            {draft.actionItems.length === 0 ? (
              <p className="text-xs text-[#666666]">No action items yet. Add a follow-up task below.</p>
            ) : (
              <ul className="space-y-2">
                {draft.actionItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#D9D9D9] px-3.5 py-2.5 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleActionItem(item.id)}
                      className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare size={16} className="text-[#1B7A42] shrink-0" />
                      ) : (
                        <Square size={16} className="text-[#8A8A87] shrink-0" />
                      )}
                      <span className={item.done ? 'line-through text-[#737373]' : 'text-black font-medium'}>
                        {item.task}
                      </span>
                    </button>
                    <span className="font-mono text-xs text-[#666666] shrink-0">
                      {item.owner} {item.dueDate ? `• ${item.dueDate}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeActionItem(item.id)}
                      aria-label={`Remove task ${item.task}`}
                      className="text-[#C93227] hover:underline text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
              <input
                aria-label="New action item task"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="New follow-up task..."
                className="sm:col-span-6 min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-3 text-xs text-black"
              />
              <input
                aria-label="Action item owner"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="Owner"
                className="sm:col-span-2 min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-2.5 text-xs text-black"
              />
              <input
                aria-label="Action item due date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="sm:col-span-2 min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-2.5 text-xs font-mono text-black"
              />
              <button
                type="button"
                onClick={() => void addActionItem()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-full bg-black text-white text-xs font-bold min-h-[40px] cursor-pointer"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Meeting Metadata + Official Letterhead */}
        <aside className="nome-card p-5 space-y-4">
          <h3 className="text-base font-extrabold text-black">Meeting Metadata &amp; Official Letterhead</h3>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#666666]">Date</span>
              <input
                value={draft.meetingDate}
                onChange={(e) => setDraft({ ...draft, meetingDate: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="YYYY-MM-DD"
                className="w-full min-h-[38px] rounded-lg border border-[#8A8A87] px-2.5 font-mono text-black"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#666666]">Start Time</span>
              <input
                value={draft.meetingTime}
                onChange={(e) => setDraft({ ...draft, meetingTime: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="09:00"
                className="w-full min-h-[38px] rounded-lg border border-[#8A8A87] px-2.5 font-mono text-black"
              />
            </label>
            <label className="col-span-2 space-y-1">
              <span className="font-semibold text-[#666666]">Location</span>
              <input
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Boardroom / Hybrid"
                className="w-full min-h-[38px] rounded-lg border border-[#8A8A87] px-2.5 text-black"
              />
            </label>
            <label className="col-span-2 space-y-1">
              <span className="font-semibold text-[#666666]">Host / Chair</span>
              <input
                value={draft.leaderName}
                onChange={(e) => setDraft({ ...draft, leaderName: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Dr. Ratna Wijaya"
                className="w-full min-h-[38px] rounded-lg border border-[#8A8A87] px-2.5 text-black"
              />
            </label>
            <label className="col-span-2 space-y-1">
              <span className="font-semibold text-[#666666]">Workspace Folder</span>
              <select
                value={draft.workspace}
                onChange={(e) => {
                  const next = { ...draft, workspace: e.target.value };
                  setDraft(next);
                  void persist(next);
                }}
                className="w-full min-h-[38px] rounded-lg border border-[#8A8A87] bg-white px-2.5 text-black"
              >
                {workspaces.map((ws) => (
                  <option key={ws.slug} value={ws.slug}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <hr className="border-[#D9D9D9]" />

          {/* Official Letterhead Toggle (N04) */}
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm font-bold text-black">Include Official Letterhead</span>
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
              className="h-5 w-5 accent-[#D4382D]"
            />
          </label>

          {draft.includeLetter && (
            <div className="rounded-xl border border-[#D9D9D9] bg-[#FEF6EC] p-3.5 space-y-2.5 text-xs">
              <div className="font-mono font-bold text-[#C93227]">OFFICIAL LETTERHEAD (YAML FRONTMATTER)</div>
              <input
                aria-label="Document Number"
                value={draft.letter?.documentNumber ?? ''}
                onChange={(e) => updateLetter({ documentNumber: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Document No. (e.g. 014/QA-OPS/2026)"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 font-mono text-black"
              />
              <input
                aria-label="Letter Subject"
                value={draft.letter?.subject ?? ''}
                onChange={(e) => updateLetter({ subject: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Subject"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 text-black"
              />
              <input
                aria-label="Letter Date YYYY-MM-DD"
                value={draft.letter?.letterDate ?? ''}
                onChange={(e) => updateLetter({ letterDate: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Letter Date (YYYY-MM-DD)"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 font-mono text-black"
              />
              <input
                aria-label="Recipient"
                value={draft.letter?.recipient ?? ''}
                onChange={(e) => updateLetter({ recipient: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Recipient"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 text-black"
              />
              <input
                aria-label="Signatory Name"
                value={draft.letter?.signatoryName ?? ''}
                onChange={(e) => updateLetter({ signatoryName: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Signatory Name"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 text-black"
              />
              <input
                aria-label="Signatory Title"
                value={draft.letter?.signatoryTitle ?? ''}
                onChange={(e) => updateLetter({ signatoryTitle: e.target.value })}
                onBlur={() => void persist(draft)}
                placeholder="Signatory Title"
                className="w-full min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-2.5 text-black"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleExport('html')}
            disabled={!draft.id && !draft.title.trim() && !draft.bodyMarkdown.trim()}
            className="nome-btn-dark w-full inline-flex items-center justify-center gap-2 text-xs cursor-pointer disabled:opacity-50"
          >
            <FileCode2 size={14} />
            Export Printable HTML / Letterhead
          </button>

          {draft.id && (
            <button
              type="button"
              onClick={() => onRequestDelete(draft)}
              className="nome-btn-danger w-full inline-flex items-center justify-center gap-2 text-xs cursor-pointer"
            >
              <Trash2 size={14} />
              Delete Local Memo (.md)
            </button>
          )}
        </aside>
      </div>
    </div>
  );
};
