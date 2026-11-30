import React, { useState } from 'react';
import { FolderPlus, Plus, Search } from 'lucide-react';
import type { MemoDocument, WorkspaceSummary } from '../../../shared/types';

interface WorkspacesViewProps {
  workspaces: WorkspaceSummary[];
  memos: MemoDocument[];
  selectedWorkspace: string | null;
  searchQuery: string;
  statusFilter: 'all' | 'draft' | 'completed';
  onSelectWorkspace: (slug: string | null) => void;
  onSearchChange: (q: string) => void;
  onStatusFilterChange: (status: 'all' | 'draft' | 'completed') => void;
  onOpenMemo: (memo: MemoDocument) => void;
  onCreateMemo: (workspaceSlug: string) => void;
  onCreateWorkspace: (name: string, description: string) => Promise<void>;
}

export const WorkspacesView: React.FC<WorkspacesViewProps> = ({
  workspaces,
  memos,
  selectedWorkspace,
  searchQuery,
  statusFilter,
  onSelectWorkspace,
  onSearchChange,
  onStatusFilterChange,
  onOpenMemo,
  onCreateMemo,
  onCreateWorkspace
}) => {
  const [showNewWs, setShowNewWs] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');

  const handleAddWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    await onCreateWorkspace(wsName.trim(), wsDesc.trim());
    setWsName('');
    setWsDesc('');
    setShowNewWs(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-black">Workspaces &amp; Local Memos</h1>
          <p className="text-sm text-[#666666]">
            Every Workspace maps directly to a local folder of standard Markdown (.md) files on your computer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewWs((v) => !v)}
            className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <FolderPlus size={14} /> New Folder
          </button>
          <button
            type="button"
            onClick={() => onCreateMemo(selectedWorkspace ?? workspaces[0]?.slug ?? 'weekly-team-sync')}
            className="nome-btn-primary inline-flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <Plus size={14} /> New Memo
          </button>
        </div>
      </div>

      {showNewWs && (
        <form onSubmit={handleAddWorkspace} className="nome-card-active p-4 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-[180px] space-y-1 text-xs">
            <span className="font-bold text-black">Folder Name</span>
            <input
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="e.g. Research Notes"
              className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] px-3 text-sm text-black"
            />
          </label>
          <label className="flex-1 min-w-[200px] space-y-1 text-xs">
            <span className="font-bold text-black">Short Description</span>
            <input
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
              placeholder="Literature reviews and summaries"
              className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] px-3 text-sm text-black"
            />
          </label>
          <button type="submit" className="nome-btn-dark text-xs cursor-pointer">
            Create Local Folder
          </button>
        </form>
      )}

      {/* 4 Pastel Nome. Workspace Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 nome-stagger">
        {workspaces.map((ws) => {
          const active = selectedWorkspace === ws.slug;
          return (
            <button
              key={ws.slug}
              type="button"
              onClick={() => onSelectWorkspace(active ? null : ws.slug)}
              style={{ backgroundColor: ws.bgHex }}
              className={`group nome-card-interactive text-left rounded-3xl p-5 cursor-pointer border ${
                active ? 'border-black ring-1 ring-black' : 'border-[#D9D9D9] hover:border-[#8A8A87]'
              }`}
            >
              <img
                src={ws.mascotFile}
                alt={`${ws.name} mascot`}
                className="h-12 w-auto mb-3 object-contain transition-transform duration-300 group-hover:-translate-y-1 group-hover:-rotate-2"
              />
              <div className="text-base font-extrabold text-black">{ws.name}</div>
              <div className="text-xs text-[#666666] mt-0.5 line-clamp-1">{ws.description || ws.slug}</div>
              <div className="mt-3 font-mono text-xs text-[#666666]">
                {ws.memoCount} {ws.memoCount === 1 ? 'Memo' : 'Memos'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666666]" />
          <input
            aria-label="Search local Memos"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Instant FTS5 search across titles, bodies, and Action Items..."
            className="w-full min-h-[42px] rounded-full border border-[#8A8A87] bg-white pl-10 pr-4 text-sm text-black"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D9D9] bg-white p-1">
          {(['all', 'draft', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => onStatusFilterChange(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                statusFilter === st ? 'bg-black text-white' : 'text-[#666666] hover:text-black'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Memo Metadata Cards List */}
      {memos.length === 0 ? (
        <div className="nome-card overflow-hidden text-center nome-scale-enter">
          <div className="h-32 w-full overflow-hidden border-b border-[#E5E4DF]">
            <img
              src="brand/media/note-cover-paper-bw.jpg"
              alt="Minimalist monochrome paper workspace"
              className="h-full w-full object-cover nome-bw-photo"
            />
          </div>
          <div className="p-8 space-y-2.5">
            <img
              src="brand/mascots/note_bot.svg"
              alt="Empty workspace mascot"
              className="h-12 w-auto mx-auto opacity-85 nome-float-slow"
            />
            <div className="text-base font-extrabold text-black">No Memos Match Your Filter</div>
            <p className="text-sm text-[#666666]">
              Create a new Memo or save any dictation straight into this Workspace folder.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3 nome-stagger">
          {memos.map((memo) => (
            <article
              key={memo.id}
              className="nome-card nome-card-interactive px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:border-black"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#666666]">{memo.id}</span>
                  <span className="font-mono text-xs text-[#737373]">
                    &bull; {memo.meetingDate || memo.updatedAt.slice(0, 10)}
                    {memo.meetingTime ? ` • ${memo.meetingTime}` : ''}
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
                  {memo.includeLetter && (
                    <span className="rounded-full bg-[#FEF6EC] border border-[#D9D9D9] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C93227]">
                      Official Letterhead
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-extrabold text-black truncate">{memo.title}</h3>
                <p className="text-xs text-[#666666] truncate">
                  Host: {memo.leaderName || 'You'} &bull; {memo.location || memo.workspace} &bull;{' '}
                  {memo.actionItems.length} Action Items &bull; {memo.id}.md
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenMemo(memo)}
                className="nome-btn-secondary text-xs shrink-0 cursor-pointer"
              >
                Open Memo
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
