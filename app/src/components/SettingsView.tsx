import React, { useState } from 'react';
import { Download, FolderOpen, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AppSettings,
  AudioDeviceInfo,
  DictationLanguage,
  DictationMode,
  PermissionStatus,
  SpeechProviderId
} from '../../../shared/types';

interface SettingsViewProps {
  settings: AppSettings;
  permissions: PermissionStatus;
  devices: AudioDeviceInfo[];
  usageSummary: {
    totalSessions: number;
    weeklyMinutesUsed: number;
    weeklyWordsCount: number;
    softCapMinutes: number | null;
    remainingMinutes: number | null;
    budgetReached: boolean;
  } | null;
  buildVersion: string;
  schemaVersion: number;
  platform: string;
  arch: string;
  profiles?: Array<{ id: string; name: string; workspaceRoot: string }>;
  onCreateProfile?: (name: string) => Promise<void>;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<string | undefined>;
  onSaveProviderKey: (provider: SpeechProviderId, key: string) => Promise<void>;
  onClearProviderKey: (provider: SpeechProviderId) => Promise<void>;
  onPickFolder: () => Promise<void>;
  onOpenFolder: () => Promise<void>;
  onOpenOsSettings: (pane: 'microphone' | 'accessibility') => Promise<void>;
  onExportData: (scope: 'history' | 'dictionary' | 'memos' | 'all') => Promise<string>;
  onRequestScopedDelete: (scope: 'history' | 'dictionary' | 'memos') => void;
  onPreviewDiagnostics: () => Promise<string>;
}

const PROVIDERS: Array<{ id: SpeechProviderId; title: string; desc: string; needsKey: boolean }> = [
  {
    id: 'local',
    title: 'Local / Keyless Demo Engine (Default)',
    desc: '100% offline, $0 forever, zero API key required. Runs local cleanup & Fact Guard.',
    needsKey: false
  },
  {
    id: 'whisper_http',
    title: 'Local Whisper HTTP Server (Offline)',
    desc: 'Connect to your local whisper.cpp --server endpoint (100% private on your device).',
    needsKey: false
  },
  {
    id: 'groq',
    title: 'Groq Whisper Large-v3-Turbo (BYO Key)',
    desc: 'Fast multilingual cloud ASR (~$0.04/hr billed directly to your own Groq account).',
    needsKey: true
  },
  {
    id: 'deepgram',
    title: 'Deepgram Nova-3 (BYO Key + Keyterm Bias)',
    desc: 'Streaming multilingual ASR with Personal Dictionary keyterm prompting.',
    needsKey: true
  },
  {
    id: 'openai',
    title: 'OpenAI gpt-4o-transcribe (BYO Key)',
    desc: 'Mixed-language transcription using your own OpenAI API key.',
    needsKey: true
  }
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  permissions,
  devices,
  usageSummary,
  buildVersion,
  schemaVersion,
  platform,
  arch,
  profiles = [],
  onCreateProfile,
  onUpdateSettings,
  onSaveProviderKey,
  onClearProviderKey,
  onPickFolder,
  onOpenFolder,
  onOpenOsSettings,
  onExportData,
  onRequestScopedDelete,
  onPreviewDiagnostics
}) => {
  const [pttInput, setPttInput] = useState(settings.pushToTalkShortcut);
  const [hfInput, setHfInput] = useState(settings.handsFreeShortcut);
  const [shortcutError, setShortcutError] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [keyNotice, setKeyNotice] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [diagPreview, setDiagPreview] = useState<string | null>(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [softCapInput, setSoftCapInput] = useState(
    settings.softCapMinutes !== null ? String(settings.softCapMinutes) : ''
  );

  const activeProviderMeta = PROVIDERS.find((p) => p.id === settings.provider) ?? PROVIDERS[0];

  const applyShortcuts = async () => {
    setShortcutError(null);
    const err = await onUpdateSettings({
      pushToTalkShortcut: pttInput,
      handsFreeShortcut: hfInput
    });
    if (err) {
      setShortcutError(err);
      setPttInput(settings.pushToTalkShortcut);
      setHfInput(settings.handsFreeShortcut);
    }
  };

  const handleSaveKey = async () => {
    if (!keyInput.trim()) return;
    await onSaveProviderKey(settings.provider, keyInput);
    setKeyInput('');
    setKeyNotice(`${settings.provider.toUpperCase()} key encrypted and saved in OS Keychain.`);
    setTimeout(() => setKeyNotice(null), 4000);
  };

  const handleExport = async (scope: 'history' | 'dictionary' | 'memos' | 'all') => {
    const file = await onExportData(scope);
    setExportNotice(`Exported ${scope} to ${file}`);
    setTimeout(() => setExportNotice(null), 5000);
  };

  const handlePreviewDiag = async () => {
    const txt = await onPreviewDiagnostics();
    setDiagPreview(txt);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-black">
          Speech Engine, Shortcuts &amp; Local Privacy Settings
        </h1>
        <p className="text-sm text-[#666666]">
          Nome. Desktop is MIT open-source, free ($0), and requires zero account. Configure your speech engine,
          shortcuts, and local folder below.
        </p>
      </div>

      {/* Pluggable Speech Engines */}
      <section className="nome-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-black">Pluggable Speech Engines (Zero Account &amp; Free)</h2>
          <span className="rounded-full bg-[#E8F8EE] px-3 py-1 font-mono text-xs font-semibold text-[#1B7A42]">
            App Cost: $0 Forever
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PROVIDERS.map((p) => {
            const active = settings.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => void onUpdateSettings({ provider: p.id })}
                className={`text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                  active ? 'border-black bg-[#F8F7F3] ring-1 ring-black' : 'border-[#D9D9D9] bg-white hover:border-[#8A8A87]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-black">{p.title}</span>
                  {active && (
                    <span className="rounded-full bg-black px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#666666]">{p.desc}</p>
              </button>
            );
          })}
        </div>

        {settings.provider === 'whisper_http' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              aria-label="Local Whisper HTTP URL"
              value={settings.whisperHttpUrl}
              onChange={(e) => void onUpdateSettings({ whisperHttpUrl: e.target.value })}
              className="flex-1 min-h-[40px] rounded-xl border border-[#8A8A87] px-3 font-mono text-xs text-black"
            />
          </div>
        )}

        {activeProviderMeta.needsKey && (
          <div className="rounded-xl border border-[#D9D9D9] bg-[#F8F7F3] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-black">
                <KeyRound size={14} className="text-[#C93227]" />
                Optional BYO {settings.provider.toUpperCase()} API Key (Encrypted via OS Keychain)
              </span>
              <span className="font-mono text-[#1B7A42]">
                {settings.hasProviderKey[settings.provider] ? 'Key Stored Encrypted' : 'No Key Set'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                aria-label="BYO API Key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder={`Paste your ${settings.provider.toUpperCase()} API key...`}
                className="flex-1 min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-3 font-mono text-xs text-black"
              />
              <button type="button" onClick={() => void handleSaveKey()} className="nome-btn-dark text-xs cursor-pointer">
                Save Encrypted Key
              </button>
              {settings.hasProviderKey[settings.provider] && (
                <button
                  type="button"
                  onClick={() => void onClearProviderKey(settings.provider)}
                  className="nome-btn-danger text-xs cursor-pointer"
                >
                  Revoke Key
                </button>
              )}
            </div>
            {keyNotice && <p className="text-xs font-semibold text-[#1B7A42]">{keyNotice}</p>}
          </div>
        )}

        {/* Local Usage Tracker & Voluntary Soft Budget (U26) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAFAFA] border border-[#D9D9D9] px-4 py-3 text-xs">
          <div className="font-mono text-[#1B7A42]">
            Local Usage (7d): {usageSummary?.weeklyMinutesUsed ?? 0} min &bull;{' '}
            {usageSummary?.weeklyWordsCount ?? 0} words &bull; {usageSummary?.totalSessions ?? 0} sessions
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="soft-cap" className="text-[#666666] font-semibold">
              Voluntary BYO Soft Cap (min/wk):
            </label>
            <input
              id="soft-cap"
              value={softCapInput}
              onChange={(e) => setSoftCapInput(e.target.value)}
              placeholder="Unlimited"
              className="w-24 min-h-[34px] rounded-lg border border-[#8A8A87] bg-white px-2.5 font-mono text-xs text-black"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = softCapInput.trim() === '' ? null : Number(softCapInput);
                void onUpdateSettings({
                  softCapMinutes: parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null
                });
              }}
              className="nome-btn-secondary text-xs min-h-[34px] px-3 cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      </section>

      {/* Shortcuts, Language, Cleanup Mode & Microphone */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="nome-card p-5 space-y-4">
          <h2 className="text-base font-extrabold text-black">Global Shortcuts &amp; Language</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-[#666666]">Push-to-Talk Shortcut</span>
              <input
                value={pttInput}
                onChange={(e) => setPttInput(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] px-3 font-mono text-black"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#666666]">Hands-Free Shortcut</span>
              <input
                value={hfInput}
                onChange={(e) => setHfInput(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] px-3 font-mono text-black"
              />
            </label>
          </div>
          {shortcutError && (
            <div role="alert" className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
              {shortcutError}
            </div>
          )}
          <button type="button" onClick={() => void applyShortcuts()} className="nome-btn-secondary text-xs cursor-pointer">
            Validate &amp; Save Shortcuts
          </button>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2">
            <label className="space-y-1">
              <span className="font-bold text-[#666666]">Dictation Language</span>
              <select
                value={settings.language}
                onChange={(e) => void onUpdateSettings({ language: e.target.value as DictationLanguage })}
                className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-3 text-black"
              >
                <option value="en">English</option>
                <option value="bilingual">Multilingual / Bilingual (EN + ID)</option>
                <option value="id">Indonesian</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#666666]">Output Mode</span>
              <select
                value={settings.mode}
                onChange={(e) => void onUpdateSettings({ mode: e.target.value as DictationMode })}
                className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-3 text-black"
              >
                <option value="clean">Clean (Strip fillers + Fact Guard)</option>
                <option value="verbatim">Verbatim (Keep exact words)</option>
              </select>
            </label>
          </div>

          <label className="flex items-center justify-between gap-3 pt-1 text-xs font-bold text-black cursor-pointer">
            <span>Optional Audio Confirmation Cues</span>
            <input
              type="checkbox"
              checked={settings.soundCuesEnabled}
              onChange={(e) => void onUpdateSettings({ soundCuesEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#D4382D]"
            />
          </label>
        </section>

        <section className="nome-card p-5 space-y-4">
          <h2 className="text-base font-extrabold text-black">Microphone &amp; OS Permissions</h2>
          <label className="block space-y-1 text-xs">
            <span className="font-bold text-[#666666]">Input Device</span>
            <select
              value={settings.selectedMicId}
              onChange={(e) => void onUpdateSettings({ selectedMicId: e.target.value })}
              className="w-full min-h-[40px] rounded-xl border border-[#8A8A87] bg-white px-3 text-sm text-black"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.isDefault ? '(Default)' : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#F8F7F3] px-3.5 py-2.5">
              <span>
                Microphone: <strong className="font-mono">{permissions.microphone}</strong>
              </span>
              <button
                type="button"
                onClick={() => void onOpenOsSettings('microphone')}
                className="font-semibold text-[#C93227] hover:underline cursor-pointer"
              >
                Open OS Settings
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#F8F7F3] px-3.5 py-2.5">
              <span>
                Accessibility: <strong className="font-mono">{permissions.accessibility}</strong>
              </span>
              {permissions.platform === 'darwin' && (
                <button
                  type="button"
                  onClick={() => void onOpenOsSettings('accessibility')}
                  className="font-semibold text-[#C93227] hover:underline cursor-pointer"
                >
                  Open OS Settings
                </button>
              )}
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <div className="text-xs font-bold text-[#666666]">Local User Folder (Source of Truth)</div>
            <div className="rounded-xl border border-[#D9D9D9] bg-[#F8F7F3] px-3.5 py-2.5 font-mono text-xs text-black truncate">
              {settings.workspaceRoot}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void onOpenFolder()}
                className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
              >
                <FolderOpen size={14} /> Open Folder
              </button>
              <button
                type="button"
                onClick={() => void onPickFolder()}
                className="nome-btn-secondary text-xs cursor-pointer"
              >
                Change Location...
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Privacy, Scoped Export/Delete & Diagnostics (U21, U23, U27) */}
      <section className="nome-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-black">
            <ShieldCheck size={18} className="text-[#1B7A42]" />
            Verified Privacy, Scoped Data Controls &amp; Diagnostics
          </h2>
          <span className="font-mono text-xs text-[#666666]">
            v{buildVersion} &bull; Schema v{schemaVersion} &bull; {platform}/{arch}
          </span>
        </div>

        <p className="font-mono text-xs text-[#1B7A42]">
          0 audio files on disk &bull; 0 remote telemetry &bull; 0 transcript content in diagnostics
        </p>

        {/* Local Profiles without Account (U28) */}
        <div className="rounded-xl border border-[#D9D9D9] bg-[#F8F7F3] p-4 space-y-2.5">
          <div className="text-xs font-bold text-black">
            Local Profiles (Zero Account &bull; Strict Data Isolation)
          </div>
          <div className="flex flex-wrap gap-2">
            {profiles.map((prof) => (
              <span
                key={prof.id}
                className={`rounded-full px-3 py-1 font-mono text-xs ${
                  prof.id === settings.profileId
                    ? 'bg-black text-white font-bold'
                    : 'bg-white border border-[#D9D9D9] text-[#666666]'
                }`}
              >
                {prof.name} ({prof.id})
              </span>
            ))}
          </div>
          {onCreateProfile && (
            <div className="flex flex-wrap gap-2 pt-1">
              <input
                aria-label="New local profile name"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="Add local profile (e.g. Campus, Work)"
                className="flex-1 min-w-[200px] min-h-[36px] rounded-lg border border-[#8A8A87] bg-white px-3 text-xs text-black"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newProfileName.trim()) return;
                  await onCreateProfile(newProfileName.trim());
                  setNewProfileName('');
                }}
                className="nome-btn-secondary min-h-[36px] text-xs cursor-pointer"
              >
                Create Local Profile
              </button>
            </div>
          )}
        </div>

        {exportNotice && (
          <div role="status" className="rounded-xl bg-[#E8F8EE] px-4 py-2.5 font-mono text-xs text-[#1B7A42]">
            {exportNotice}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport('all')}
            className="nome-btn-secondary inline-flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <Download size={14} /> Export All Data (.json)
          </button>
          <button
            type="button"
            onClick={() => void handleExport('history')}
            className="nome-btn-secondary text-xs cursor-pointer"
          >
            Export History Only
          </button>
          <button
            type="button"
            onClick={() => void handlePreviewDiag()}
            className="nome-btn-secondary text-xs cursor-pointer"
          >
            Preview Content-Free Diagnostics
          </button>
          <button
            type="button"
            onClick={() => onRequestScopedDelete('history')}
            className="nome-btn-danger inline-flex items-center gap-1.5 text-xs cursor-pointer"
          >
            <Trash2 size={14} /> Delete History Only
          </button>
          <button
            type="button"
            onClick={() => onRequestScopedDelete('dictionary')}
            className="nome-btn-danger text-xs cursor-pointer"
          >
            Delete Dictionary Only
          </button>
        </div>

        {diagPreview && (
          <pre className="max-h-48 overflow-auto rounded-xl border border-[#D9D9D9] bg-[#161615] p-3.5 font-mono text-[11px] text-[#F8F7F3]">
            {diagPreview}
          </pre>
        )}
      </section>
    </div>
  );
};
