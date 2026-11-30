import React from 'react';
import { Copy, FilePlus2, Search, Trash2 } from 'lucide-react';
import type { DictationHistoryItem } from '../../../shared/types';

interface HistoryViewProps {
  items: DictationHistoryItem[];
  saveHistoryEnabled: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleSaveHistory: (enabled: boolean) => Promise<void>;
  onCopy: (text: string) => void;
  onSaveToMemo: (text: string) => void;
  onDeleteItem: (id: string) => Promise<void>;
  onRequestClearAll: () => void;
}

function getDateGroupLabel(iso: string): string {
  const day = iso.slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  if (day === today) return 'Today';
  if (day === yesterday) return 'Yesterday';
  return day;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  saveHistoryEnabled,
  searchQuery,
  onSearchChange,
  onToggleSaveHistory,
  onCopy,
  onSaveToMemo,
  onDeleteItem,
  onRequestClearAll
}) => {
  const grouped = new Map<string, DictationHistoryItem[]>();
  for (const item of items) {
    const label = getDateGroupLabel(item.createdAt);
    const list = grouped.get(label) ?? [];
    list.push(item);
    grouped.set(label, list);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-black">Local Dictation History</h1>
          <p className="text-sm text-[#666666]">
            Stored strictly on your computer. Turn off history anytime to keep dictations ephemeral.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="nome-card px-4 py-2 inline-flex items-center gap-2.5 text-xs font-bold text-black cursor-pointer">
            <input
              type="checkbox"
              checked={saveHistoryEnabled}
              onChange={(e) => void onToggleSaveHistory(e.target.checked)}
              className="h-4 w-4 accent-[#D4382D]"
            />
            Save Local History
          </label>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="nome-btn-danger text-xs cursor-pointer"
            >
              Delete All History
            </button>
          )}
        </div>
      </div>

      {!saveHistoryEnabled && (
        <div className="rounded-2xl border border-[#D9D9D9] bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E] font-medium">
          Local Dictation History is turned off. New dictations will not be saved here.
        </div>
      )}

      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666666]" />
        <input
          aria-label="Search dictation history"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search past dictations or target app..."
          className="w-full min-h-[42px] rounded-full border border-[#8A8A87] bg-white pl-10 pr-4 text-sm text-black"
        />
      </div>

      {items.length === 0 ? (
        <div className="nome-card overflow-hidden text-center nome-scale-enter">
          <div className="h-36 w-full overflow-hidden border-b border-[#E5E4DF]">
            <img
              src="brand/media/voice-acoustics-bw.jpg"
              alt="Minimalist monochrome studio microphone"
              className="h-full w-full object-cover nome-bw-photo"
            />
          </div>
          <div className="p-8 space-y-2">
            <div className="text-base font-extrabold text-black">No Dictation History Yet</div>
            <p className="text-sm text-[#666666]">
              Use Quick Dictate on Home or hold your global shortcut to start your first dictation.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5 nome-stagger">
          {[...grouped.entries()].map(([groupLabel, rows]) => (
            <section key={groupLabel} className="space-y-2.5">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#666666]">
                {groupLabel} ({rows.length})
              </h2>
              {rows.map((item) => (
                <div
                  key={item.id}
                  className="nome-card px-5 py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-sm font-medium text-black">{item.deliveredText}</p>
                    <p className="font-mono text-xs text-[#666666]">
                      {item.createdAt.slice(0, 16).replace('T', ' ')} &bull;{' '}
                      {item.mode === 'clean' ? 'Clean' : 'Verbatim'} ({item.language.toUpperCase()}) &bull;{' '}
                      {item.targetApp || item.deliveryOutcome}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCopy(item.deliveredText)}
                      className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
                    >
                      <Copy size={13} /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveToMemo(item.deliveredText)}
                      className="nome-btn-dark inline-flex items-center gap-1.5 text-xs cursor-pointer"
                    >
                      <FilePlus2 size={13} /> To Memo
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteItem(item.id)}
                      aria-label="Delete history item"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D9D9D9] text-[#C93227] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
