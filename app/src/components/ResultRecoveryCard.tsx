import React, { useEffect, useState } from 'react';
import { Copy, FilePlus2, RotateCcw, X } from 'lucide-react';
import type { RecoveryPayload, RecoveryReason, WorkspaceSummary } from '../../../shared/types';

interface ResultRecoveryCardProps {
  recovery: RecoveryPayload;
  workspaces: WorkspaceSummary[];
  onCopy: (text: string) => void;
  onSaveToMemo: (text: string, workspaceSlug: string) => void;
  onRetry?: () => void;
  onDismiss: () => void;
}

const REASON_BADGE: Record<RecoveryReason, { label: string; bg: string; color: string }> = {
  FocusChanged: { label: 'Focus Changed', bg: '#FEF3C7', color: '#92400E' },
  FactWarning: { label: 'Review Critical Facts', bg: '#FEF3C7', color: '#92400E' },
  InsertFailed: { label: 'Insert Cancelled', bg: '#FEE2E2', color: '#991B1B' },
  SecureField: { label: 'Secure Field Blocked', bg: '#FEE2E2', color: '#991B1B' },
  TerminalBlocked: { label: 'Terminal Blocked', bg: '#FEE2E2', color: '#991B1B' },
  UIPIBlocked: { label: 'Insert Cancelled / UIPI', bg: '#FEE2E2', color: '#991B1B' },
  NoTarget: { label: 'Held in Result Card', bg: '#F0EEFF', color: '#5B45D9' },
  LowConfidenceOrPartial: { label: 'Partial / Low Confidence', bg: '#FEF3C7', color: '#92400E' },
  AmbiguousPaste: { label: 'Verify Target Field', bg: '#FEF3C7', color: '#92400E' },
  ManualRetry: { label: 'Retried From RAM', bg: '#E8F8EE', color: '#1B7A42' }
};

export const ResultRecoveryCard: React.FC<ResultRecoveryCardProps> = ({
  recovery,
  workspaces,
  onCopy,
  onSaveToMemo,
  onRetry,
  onDismiss
}) => {
  const [showRaw, setShowRaw] = useState(false);
  const [selectedWs, setSelectedWs] = useState(workspaces[0]?.slug ?? 'weekly-team-sync');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (workspaces.length > 0 && !workspaces.some((w) => w.slug === selectedWs)) {
      setSelectedWs(workspaces[0].slug);
    }
  }, [workspaces, selectedWs]);

  const badge = REASON_BADGE[recovery.reason];
  const displayText = recovery.result
    ? showRaw
      ? recovery.result.rawText
      : recovery.result.cleanText
    : '';

  const handleCopy = () => {
    if (!displayText) return;
    onCopy(displayText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      role="region"
      aria-label="Private Dictation Result and Recovery Card"
      className="nome-card-active nome-scale-enter p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          style={{ backgroundColor: badge.bg, color: badge.color }}
          className="inline-flex items-center rounded-full px-3 py-1 font-mono text-xs font-semibold"
        >
          {badge.label}
        </span>
        <div className="flex items-center gap-3">
          {recovery.canRetryFromRam && (
            <span className="font-mono text-xs text-[#666666]">RAM recovery window: up to 02:00</span>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close recovery card"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D9D9D9] text-[#666666] hover:text-black cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-base font-extrabold text-black">{recovery.headline}</h3>
        <p className="mt-1 text-sm text-[#666666]">{recovery.explanation}</p>
      </div>

      {recovery.result && (
        <div className="rounded-xl border border-[#D9D9D9] bg-[#F8F7F3] p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-[#666666]">
            <span className="font-mono uppercase">
              {showRaw ? 'Verbatim (Raw)' : 'Clean Mode'} &bull; {recovery.result.provider}
            </span>
            {recovery.result.safetyFlags.length > 0 && (
              <span className="font-mono font-semibold text-[#92400E]">
                Flags: {recovery.result.safetyFlags.join(', ')}
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-black whitespace-pre-wrap">{displayText}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {displayText && (
            <button
              type="button"
              onClick={handleCopy}
              className="nome-btn-primary inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <Copy size={15} />
              {copied ? 'Copied' : 'Copy Text'}
            </button>
          )}
          {displayText && (
            <div className="inline-flex items-center gap-2">
              <select
                aria-label="Choose Workspace for Memo"
                value={selectedWs}
                onChange={(e) => setSelectedWs(e.target.value)}
                className="min-h-[42px] rounded-full border border-[#8A8A87] bg-white px-3 text-xs font-medium text-black"
              >
                {workspaces.map((ws) => (
                  <option key={ws.slug} value={ws.slug}>
                    {ws.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onSaveToMemo(displayText, selectedWs)}
                className="nome-btn-dark inline-flex items-center gap-2 text-sm cursor-pointer"
              >
                <FilePlus2 size={15} />
                Save to Memo
              </button>
            </div>
          )}
          {recovery.canRetryFromRam && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="nome-btn-secondary inline-flex items-center gap-2 text-sm cursor-pointer"
            >
              <RotateCcw size={15} />
              Retry From RAM
            </button>
          )}
        </div>

        {recovery.result && (
          <button
            type="button"
            onClick={() => setShowRaw((prev) => !prev)}
            className="text-sm font-semibold text-[#C93227] hover:underline cursor-pointer"
          >
            {showRaw ? 'Switch to Clean' : 'Toggle Raw'}
          </button>
        )}
      </div>
    </section>
  );
};
