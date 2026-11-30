import React from 'react';
import { AlertTriangle, Check, Lock, MicOff, WifiOff, X } from 'lucide-react';
import type { HudVisualState } from '../../../shared/types';

interface RecordingHudProps {
  state: HudVisualState;
  message: string;
  elapsedSec: number;
  rmsLevel: number; // 0..1
  shortcutLabel: string;
  onStop?: () => void;
  onCancel?: () => void;
  onDismiss?: () => void;
  onSwitchLocal?: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Active-only floating bottom-center recording pill.
 * Hidden completely while idle ('Ready') to keep the workspace calm and uncluttered.
 */
export const RecordingHud: React.FC<RecordingHudProps> = ({
  state,
  message,
  elapsedSec,
  rmsLevel,
  onStop,
  onCancel,
  onDismiss,
  onSwitchLocal
}) => {
  if (state === 'Ready') {
    return null;
  }

  const isUrgent = state === 'Blocked' || state === 'OfflineOrError' || state === 'NearCap';
  const bars = [0.38, 0.78, 1.0, 0.72, 0.42].map((weight) => {
    if (state === 'Silence') return 4;
    if (state === 'Listening' || state === 'NearCap') {
      return Math.max(5, Math.min(20, Math.round(5 + rmsLevel * 18 * weight)));
    }
    return 6;
  });

  return (
    <div
      role="status"
      aria-live={isUrgent ? 'assertive' : 'polite'}
      aria-atomic="true"
      className="fixed bottom-6 left-1/2 z-40 nome-hud-pill nome-hud-float inline-flex items-center gap-3 px-4 py-2.5 text-sm font-medium select-none max-w-[92vw]"
    >
      {/* Visual icon with animated coral sonar ring during active listening */}
      {state === 'Inserted' ? (
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1B7A42] text-white">
          <Check size={13} strokeWidth={3} aria-hidden="true" />
        </span>
      ) : state === 'Blocked' ? (
        <Lock size={15} className="shrink-0 text-[#FF5347]" aria-hidden="true" />
      ) : state === 'OfflineOrError' ? (
        <WifiOff size={15} className="shrink-0 text-[#FF5347]" aria-hidden="true" />
      ) : state === 'Silence' ? (
        <MicOff size={15} className="shrink-0 text-[#A3A3A0]" aria-hidden="true" />
      ) : state === 'NearCap' ? (
        <AlertTriangle size={15} className="shrink-0 text-[#FFD027]" aria-hidden="true" />
      ) : (
        <span className="relative inline-flex h-3 w-3 shrink-0 items-center justify-center" aria-hidden="true">
          {state === 'Listening' && (
            <span className="absolute inset-0 rounded-full bg-[#FF5347] nome-sonar-ring" />
          )}
          <span
            className={`relative h-3 w-3 rounded-full ${
              state === 'Processing' ? 'bg-[#FFD027] animate-pulse' : 'bg-[#FF5347]'
            }`}
          />
        </span>
      )}

      {/* 5-bar RMS meter for Listening / NearCap / Silence */}
      {(state === 'Listening' || state === 'NearCap' || state === 'Silence') && (
        <span className="inline-flex items-center gap-[3px] h-5 shrink-0" aria-hidden="true">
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

      <span className="font-semibold text-[#F8F7F3] truncate">{message}</span>

      {(state === 'Listening' || state === 'NearCap' || state === 'Silence') && (
        <div className="flex items-center gap-2 shrink-0">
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
              className="rounded-full bg-[#D4382D] px-3 py-1 text-xs font-bold text-white hover:bg-[#B82D23] active:scale-95 transition-transform cursor-pointer"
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
          className="rounded-full border border-[#52524E] px-2.5 py-1 text-xs font-medium text-[#F8F7F3] hover:bg-[#262625] cursor-pointer shrink-0"
        >
          Cancel
        </button>
      )}

      {(state === 'OfflineOrError' || state === 'Blocked') && (
        <div className="flex items-center gap-2 shrink-0">
          {state === 'OfflineOrError' && onSwitchLocal && (
            <button
              type="button"
              onClick={onSwitchLocal}
              className="rounded-full bg-[#FFFFFF] px-3 py-1 text-xs font-bold text-[#000000] cursor-pointer"
            >
              Switch to Local
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss status notice"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#52524E] text-[#D9D9D9] hover:bg-[#262625] cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
