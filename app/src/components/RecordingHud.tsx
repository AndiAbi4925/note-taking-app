import React from 'react';
import { AlertTriangle, Check, Lock, MicOff, WifiOff } from 'lucide-react';
import type { HudVisualState } from '../../../shared/types';

interface RecordingHudProps {
  state: HudVisualState;
  message: string;
  elapsedSec: number;
  rmsLevel: number; // 0..1
  shortcutLabel: string;
  onStop?: () => void;
  onCancel?: () => void;
  onSwitchLocal?: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const RecordingHud: React.FC<RecordingHudProps> = ({
  state,
  message,
  elapsedSec,
  rmsLevel,
  shortcutLabel,
  onStop,
  onCancel,
  onSwitchLocal
}) => {
  const isUrgent = state === 'Blocked' || state === 'OfflineOrError' || state === 'NearCap';
  const bars = [0.35, 0.72, 1.0, 0.65, 0.4].map((weight) => {
    if (state === 'Silence') return 4;
    if (state === 'Listening' || state === 'NearCap') {
      return Math.max(5, Math.min(20, Math.round(4 + rmsLevel * 18 * weight)));
    }
    return 6;
  });

  return (
    <div
      role="status"
      aria-live={isUrgent ? 'assertive' : 'polite'}
      aria-atomic="true"
      className="nome-hud-pill inline-flex items-center gap-3 px-4 py-2.5 text-sm font-medium select-none"
    >
      {/* Visual icon paired with explicit text status (U07, U25) */}
      {state === 'Inserted' ? (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1B7A42] text-white">
          <Check size={13} strokeWidth={3} aria-hidden="true" />
        </span>
      ) : state === 'Blocked' ? (
        <Lock size={15} className="text-[#FF5347]" aria-hidden="true" />
      ) : state === 'OfflineOrError' ? (
        <WifiOff size={15} className="text-[#FF5347]" aria-hidden="true" />
      ) : state === 'Silence' ? (
        <MicOff size={15} className="text-[#A3A3A0]" aria-hidden="true" />
      ) : state === 'NearCap' ? (
        <AlertTriangle size={15} className="text-[#FFD027]" aria-hidden="true" />
      ) : (
        <span
          className={`h-3 w-3 rounded-full ${
            state === 'Listening' ? 'bg-[#FF5347] animate-pulse' : state === 'Processing' ? 'bg-[#FFD027]' : 'bg-[#FF5347]'
          }`}
          aria-hidden="true"
        />
      )}

      {/* 5-bar RMS meter for Listening / NearCap / Silence */}
      {(state === 'Listening' || state === 'NearCap' || state === 'Silence') && (
        <span className="inline-flex items-center gap-[3px] h-5" aria-hidden="true">
          {bars.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}px` }}
              className={`w-[3px] rounded-full transition-all duration-100 ${
                state === 'Silence' ? 'bg-[#666666]' : state === 'NearCap' ? 'bg-[#FFD027]' : 'bg-[#FF5347]'
              }`}
            />
          ))}
        </span>
      )}

      <span className="font-semibold text-[#F8F7F3] whitespace-nowrap">{message}</span>

      {/* Metadata chip / actions */}
      {state === 'Ready' && (
        <span className="rounded-md bg-[#262625] px-2 py-0.5 font-mono text-xs text-[#D9D9D9]">
          {shortcutLabel}
        </span>
      )}

      {(state === 'Listening' || state === 'NearCap' || state === 'Silence') && (
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-xs ${
              state === 'NearCap' ? 'bg-[#FEF3C7] text-[#92400E] font-bold' : 'bg-[#262625] text-[#D9D9D9]'
            }`}
          >
            {formatTimer(elapsedSec)}
          </span>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="rounded-full bg-[#D4382D] px-3 py-1 text-xs font-bold text-white hover:bg-[#B82D23] cursor-pointer"
            >
              Finish
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-[#52524E] px-2.5 py-1 text-xs font-medium text-[#F8F7F3] hover:bg-[#262625] cursor-pointer"
            >
              Esc Cancel
            </button>
          )}
        </div>
      )}

      {state === 'Processing' && onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-[#52524E] px-2.5 py-1 text-xs font-medium text-[#F8F7F3] hover:bg-[#262625] cursor-pointer"
        >
          Cancel
        </button>
      )}

      {state === 'OfflineOrError' && onSwitchLocal && (
        <button
          type="button"
          onClick={onSwitchLocal}
          className="rounded-full bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#000000] cursor-pointer"
        >
          Switch to Local
        </button>
      )}
    </div>
  );
};
