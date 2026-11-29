import React, { useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import type { DictionaryEntry } from '../../../shared/types';

interface DictionaryViewProps {
  entries: DictionaryEntry[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddTerm: (term: string, locale: string, notes: string) => Promise<void>;
  onDeleteTerm: (id: string) => Promise<void>;
  onExportDictionary: () => Promise<string>;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  entries,
  searchQuery,
  onSearchChange,
  onAddTerm,
  onDeleteTerm,
  onExportDictionary
}) => {
  const [term, setTerm] = useState('');
  const [locale, setLocale] = useState('multi');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!term.trim()) {
      setErrorMsg('Enter a term, name, or identifier first.');
      return;
    }
    try {
      await onAddTerm(term, locale, notes);
      setTerm('');
      setNotes('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add dictionary term.');
    }
  };

  const handleExport = async () => {
    const outPath = await onExportDictionary();
    setExportMsg(`Exported dictionary to ${outPath}`);
    setTimeout(() => setExportMsg(null), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-black">Personal Dictionary</h1>
          <p className="text-sm text-[#666666]">
            Protect custom names, acronyms, and camelCase code identifiers during dictation. Duplicates are blocked automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExport()}
          className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
        >
          <Download size={14} /> Export Dictionary (.json)
        </button>
      </div>

      {exportMsg && (
        <div role="status" className="rounded-xl border border-[#1B7A42] bg-[#E8F8EE] px-4 py-2.5 font-mono text-xs text-[#1B7A42]">
          {exportMsg}
        </div>
      )}

      {/* Add Term Form with Duplicate Guard */}
      <form onSubmit={handleSubmit} className="nome-card p-5 space-y-4">
        <div className="text-base font-extrabold text-black">Add Dictionary Term</div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="dict-term" className="text-xs font-bold text-black">
              Term or Identifier
            </label>
            <input
              id="dict-term"
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="e.g. processInvoice, retryCount, Dara Maheswari"
              className={`w-full min-h-[42px] rounded-xl px-3.5 text-sm font-mono text-black ${
                errorMsg
                  ? 'border-2 border-[#C93227] bg-[#FEE2E2]/40'
                  : 'border border-[#8A8A87] bg-white'
              }`}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label htmlFor="dict-locale" className="text-xs font-bold text-black">
              Scope
            </label>
            <select
              id="dict-locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#8A8A87] bg-white px-3 text-sm text-black"
            >
              <option value="multi">Multilingual</option>
              <option value="en">English</option>
              <option value="id">Indonesian</option>
              <option value="code">Code</option>
            </select>
          </div>
          <div className="md:col-span-3 space-y-1">
            <label htmlFor="dict-notes" className="text-xs font-bold text-black">
              Notes (Optional)
            </label>
            <input
              id="dict-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Code identifier / person"
              className="w-full min-h-[42px] rounded-xl border border-[#8A8A87] bg-white px-3 text-sm text-black"
            />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="nome-btn-primary w-full inline-flex items-center justify-center gap-1.5 text-xs cursor-pointer"
            >
              <Plus size={14} /> Add Term
            </button>
          </div>
        </div>
        {errorMsg && (
          <div role="alert" className="text-xs font-semibold text-[#C93227]">
            {errorMsg}
          </div>
        )}
      </form>

      {/* Search & Saved Terms */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666666]" />
        <input
          aria-label="Search Personal Dictionary"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Filter saved terms..."
          className="w-full min-h-[42px] rounded-full border border-[#8A8A87] bg-white pl-10 pr-4 text-sm text-black"
        />
      </div>

      <div className="nome-card p-5 space-y-3">
        <div className="text-sm font-bold text-black">
          Saved Terms ({entries.length} Active &bull; Sent Only to Active Session)
        </div>
        {entries.length === 0 ? (
          <p className="text-sm text-[#666666] py-4">
            No custom terms yet. Add names, acronyms, or camelCase identifiers above.
          </p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#D9D9D9] bg-[#F8F7F3] px-4 py-2.5"
              >
                <div className="min-w-0">
                  <div className="font-mono text-sm font-bold text-black">{entry.displayTerm}</div>
                  <div className="text-xs text-[#666666]">
                    {entry.locale} {entry.notes ? `• ${entry.notes}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteTerm(entry.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#C93227] hover:underline cursor-pointer"
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
