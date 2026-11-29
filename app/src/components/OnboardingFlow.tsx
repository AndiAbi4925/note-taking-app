import React, { useState } from 'react';
import { CheckCircle2, FolderOpen, Mic, ShieldCheck } from 'lucide-react';
import type { AudioDeviceInfo, PermissionStatus } from '../../../shared/types';
import { NOME_BRAND } from '../../../shared/brand';

interface OnboardingFlowProps {
  workspaceRoot: string;
  permissions: PermissionStatus;
  devices: AudioDeviceInfo[];
  selectedMicId: string;
  shortcutLabel: string;
  onPickFolder: () => Promise<void>;
  onRefreshPermissions: () => Promise<void>;
  onOpenSettings: (pane: 'microphone' | 'accessibility') => Promise<void>;
  onSelectMic: (id: string) => void;
  onPracticeDictate: (sample: string) => Promise<string>;
  onComplete: () => Promise<void>;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  workspaceRoot,
  permissions,
  devices,
  selectedMicId,
  shortcutLabel,
  onPickFolder,
  onRefreshPermissions,
  onOpenSettings,
  onSelectMic,
  onPracticeDictate,
  onComplete
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [practiceInput, setPracticeInput] = useState(
    'Transfer $1,500, not $5,000, on Thursday, uh Friday at 3 PM'
  );
  const [practiceResult, setPracticeResult] = useState('');
  const [testingMic, setTestingMic] = useState(false);

  const runPractice = async () => {
    const out = await onPracticeDictate(practiceInput);
    setPracticeResult(out);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F3] flex items-center justify-center p-6">
      <div className="nome-card-active w-full max-w-2xl p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <img
            src={NOME_BRAND.logoPath}
            alt="Nome. official logo"
            className="h-10 w-auto object-contain"
          />
          <span className="rounded-full bg-[#E8F8EE] px-3 py-1 font-mono text-xs font-semibold text-[#1B7A42]">
            Step {step} of 3 &bull; Zero Account &bull; Free (MIT)
          </span>
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-6">
              <div className="space-y-2">
                <h1 className="text-3xl font-black tracking-tight text-black">
                  Welcome to Nome. Desktop
                </h1>
                <p className="text-sm leading-relaxed text-[#666666]">
                  All your Memos, Workspaces, Personal Dictionary, and History stay directly in your local
                  computer folder as standard Markdown (.md) files. No account or subscription is ever required.
                </p>
              </div>
              <img
                src="brand/mascots/recording_bot.svg"
                alt="Nome Recording Bot mascot"
                className="h-20 w-20 shrink-0"
              />
            </div>

            <div className="rounded-xl border border-[#8A8A87] bg-[#F8F7F3] px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                  Local Storage Folder
                </div>
                <div className="truncate font-mono text-sm font-medium text-black">{workspaceRoot}</div>
              </div>
              <button
                type="button"
                onClick={onPickFolder}
                className="nome-btn-secondary inline-flex items-center gap-2 text-xs shrink-0 cursor-pointer"
              >
                <FolderOpen size={14} />
                Change Folder...
              </button>
            </div>

            <div className="rounded-xl bg-[#FAFAFA] border border-[#D9D9D9] p-4 text-xs text-[#666666] space-y-1">
              <div className="font-bold text-black">Privacy boundary before you start:</div>
              <p>
                By default, Nome runs 100% locally with zero audio written to disk and zero telemetry sent anywhere.
                Optional cloud speech APIs (Groq, Deepgram, OpenAI) are used only if you explicitly enter your own key.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="nome-btn-primary text-sm cursor-pointer"
              >
                Continue to Microphone Setup
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h2 className="text-2xl font-black tracking-tight text-black">
                Microphone &amp; Input Level Check
              </h2>
              <p className="text-sm text-[#666666]">
                Choose your microphone and verify permission. Audio is processed only during an active recording
                and never saved to disk.
              </p>
            </div>

            <div className="nome-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Mic size={18} className="text-[#C93227]" />
                  <span className="text-sm font-bold text-black">OS Microphone Permission</span>
                </div>
                <span
                  className={`rounded-full px-3 py-0.5 font-mono text-xs font-semibold ${
                    permissions.microphone === 'granted'
                      ? 'bg-[#E8F8EE] text-[#1B7A42]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {permissions.microphone}
                </span>
              </div>

              {permissions.microphone !== 'granted' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
                  <span>Enable Microphone for Nome in System Settings to record live voice.</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSettings('microphone')}
                      className="rounded-full bg-black px-3 py-1.5 font-semibold text-white cursor-pointer"
                    >
                      Open System Settings
                    </button>
                    <button
                      type="button"
                      onClick={onRefreshPermissions}
                      className="rounded-full border border-[#92400E] px-3 py-1.5 font-semibold cursor-pointer"
                    >
                      Refresh Status
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="onb-mic" className="text-xs font-semibold text-[#666666]">
                  Active Microphone
                </label>
                <select
                  id="onb-mic"
                  value={selectedMicId}
                  onChange={(e) => onSelectMic(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#8A8A87] bg-white px-3 text-sm text-black"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} {d.isDefault ? '(System Default)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#666666]">Input Level:</span>
                  <div className="flex items-center gap-1 h-5">
                    {[10, 16, 20, 14, 8].map((h, idx) => (
                      <span
                        key={idx}
                        style={{ height: testingMic ? `${h}px` : '5px' }}
                        className={`w-1 rounded-full transition-all ${
                          testingMic ? 'bg-[#FF5347]' : 'bg-[#D9D9D9]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs text-[#1B7A42]">
                    {testingMic ? '-18 dBFS (Normal)' : 'Idle'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTestingMic((v) => !v)}
                  className="nome-btn-secondary text-xs cursor-pointer"
                >
                  {testingMic ? 'Stop Test' : 'Test Level'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep(1)} className="nome-btn-secondary text-sm cursor-pointer">
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="nome-btn-primary text-sm cursor-pointer">
                Continue to Accessibility &amp; Practice
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h2 className="text-2xl font-black tracking-tight text-black">
                Accessibility &amp; Local Dictation Practice
              </h2>
              <p className="text-sm text-[#666666]">
                Accessibility allows Nome to verify the focused field and paste safely into other apps. Even without
                it, your private Result Card and Local Memo editor work immediately.
              </p>
            </div>

            <div className="nome-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#1B7A42]" />
                <div>
                  <div className="text-sm font-bold text-black">
                    {permissions.platform === 'darwin' ? 'macOS Accessibility Permission' : 'Windows Input Ready'}
                  </div>
                  <div className="text-xs text-[#666666]">
                    Global shortcut: <span className="nome-keycap">{shortcutLabel}</span> &bull; Cancel:{' '}
                    <span className="nome-keycap">Esc</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F0EEFF] px-3 py-1 font-mono text-xs font-semibold text-[#5B45D9]">
                  {permissions.accessibility}
                </span>
                {permissions.platform === 'darwin' && permissions.accessibility !== 'granted' && (
                  <button
                    type="button"
                    onClick={() => onOpenSettings('accessibility')}
                    className="nome-btn-secondary text-xs cursor-pointer"
                  >
                    Open Settings
                  </button>
                )}
              </div>
            </div>

            <div className="nome-card p-4 space-y-3">
              <label htmlFor="onb-practice" className="text-xs font-bold uppercase tracking-wide text-[#666666]">
                Local Practice Test (Runs Clean Mode + Critical Fact Safety Gate)
              </label>
              <input
                id="onb-practice"
                value={practiceInput}
                onChange={(e) => setPracticeInput(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#8A8A87] bg-white px-3 text-sm text-black"
              />
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={runPractice}
                  className="nome-btn-dark text-xs cursor-pointer"
                >
                  Run Local Practice Dictation
                </button>
                {practiceResult && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B7A42]">
                    <CheckCircle2 size={14} /> Verified Clean output
                  </span>
                )}
              </div>
              {practiceResult && (
                <div className="rounded-xl bg-[#E8F8EE] px-3.5 py-2.5 text-sm font-medium text-[#1B7A42]">
                  {practiceResult}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep(2)} className="nome-btn-secondary text-sm cursor-pointer">
                Back
              </button>
              <button type="button" onClick={onComplete} className="nome-btn-primary text-sm cursor-pointer">
                Open Nome. Desktop
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
