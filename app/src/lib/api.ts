import type {
  AppSettings,
  AudioDeviceInfo,
  DictationHistoryItem,
  DictationLanguage,
  DictationMode,
  DictationResult,
  DictionaryEntry,
  MemoDocument,
  PermissionStatus,
  SpeechProviderId,
  WorkspaceSummary
} from '../../../shared/types';
import type { NomeDesktopBridge } from '../../electron/preload';

declare global {
  interface Window {
    nomeDesktop?: NomeDesktopBridge;
  }
}

export interface GatewayRuntimeInfo {
  url: string;
  token: string;
  workspaceRoot: string;
  platform: string;
  arch: string;
  version: string;
  shortcutsPaused: boolean;
}

class NomeApiClient {
  private info: GatewayRuntimeInfo | null = null;

  public async init(): Promise<GatewayRuntimeInfo> {
    if (window.nomeDesktop) {
      this.info = await window.nomeDesktop.getGatewayInfo();
      return this.info;
    }
    this.info = {
      url: 'http://127.0.0.1:47821',
      token: '',
      workspaceRoot: '~/Documents/Nome',
      platform: 'darwin',
      arch: 'arm64',
      version: '1.0.0',
      shortcutsPaused: false
    };
    return this.info;
  }

  public getInfo(): GatewayRuntimeInfo | null {
    return this.info;
  }

  public updateConnection(patch: Partial<GatewayRuntimeInfo>): void {
    if (this.info) {
      this.info = { ...this.info, ...patch };
    }
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    if (!this.info) await this.init();
    const res = await fetch(`${this.info!.url}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Nome-Session-Token': this.info!.token,
        ...(options?.headers ?? {})
      }
    });
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error ?? `Request failed (${res.status})`);
    }
    return data;
  }

  public getHealth() {
    return this.request<{
      ok: boolean;
      buildVersion: string;
      schemaVersion: number;
      workspaceRoot: string;
      remoteTelemetryEnabled: boolean;
    }>('/api/v1/health');
  }

  public getSettings() {
    return this.request<AppSettings>('/api/v1/settings');
  }

  public updateSettings(patch: Partial<AppSettings>) {
    return this.request<{ settings: AppSettings; shortcutError?: string }>('/api/v1/settings', {
      method: 'PUT',
      body: JSON.stringify(patch)
    });
  }

  public async listWorkspaces(): Promise<WorkspaceSummary[]> {
    const res = await this.request<{ workspaces: WorkspaceSummary[] }>('/api/v1/workspaces');
    return res.workspaces;
  }

  public createWorkspace(name: string, description: string, bgHex: string) {
    return this.request<WorkspaceSummary>('/api/v1/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name, description, bgHex })
    });
  }

  public async listMemos(filters?: { workspace?: string; status?: string; q?: string }): Promise<MemoDocument[]> {
    const params = new URLSearchParams();
    if (filters?.workspace) params.set('workspace', filters.workspace);
    if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters?.q) params.set('q', filters.q);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await this.request<{ memos: MemoDocument[] }>(`/api/v1/memos${qs}`);
    return res.memos;
  }

  public async saveMemo(payload: Partial<MemoDocument> & { workspace: string; title: string; bodyMarkdown: string }): Promise<MemoDocument | null> {
    if (payload.id) {
      const res = await this.request<{ memo: MemoDocument | null }>(`/api/v1/memos/${encodeURIComponent(payload.id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      return res.memo;
    }
    const res = await this.request<{ memo: MemoDocument | null }>('/api/v1/memos', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.memo;
  }

  public deleteMemo(id: string) {
    return this.request<{ deleted: boolean }>(`/api/v1/memos/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public exportMemo(id: string, format: 'md' | 'html') {
    return this.request<{ filePath: string; content: string }>(`/api/v1/memos/${encodeURIComponent(id)}/export`, {
      method: 'POST',
      body: JSON.stringify({ format })
    });
  }

  public async listDictionary(q?: string): Promise<DictionaryEntry[]> {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    const res = await this.request<{ entries: DictionaryEntry[] }>(`/api/v1/dictionary${qs}`);
    return res.entries;
  }

  public async addDictionaryTerm(displayTerm: string, locale = 'multi', notes = ''): Promise<DictionaryEntry> {
    const res = await this.request<{ entry: DictionaryEntry }>('/api/v1/dictionary', {
      method: 'POST',
      body: JSON.stringify({ displayTerm, locale, notes })
    });
    return res.entry;
  }

  public deleteDictionaryTerm(id: string) {
    return this.request<{ deleted: boolean }>(`/api/v1/dictionary/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public async listHistory(q?: string): Promise<DictationHistoryItem[]> {
    const qs = q ? `?q=${encodeURIComponent(q)}` : '';
    const res = await this.request<{ items: DictationHistoryItem[] }>(`/api/v1/history${qs}`);
    return res.items;
  }

  public deleteHistoryItem(id: string) {
    return this.request<{ deleted: boolean }>(`/api/v1/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  public getUsageSummary() {
    return this.request<{
      totalSessions: number;
      weeklyMinutesUsed: number;
      weeklyWordsCount: number;
      softCapMinutes: number | null;
      remainingMinutes: number | null;
      budgetReached: boolean;
    }>('/api/v1/usage/summary');
  }

  public checkPreflight(params: { provider?: SpeechProviderId; clientOffline?: boolean }) {
    return this.request<{ ok: boolean; code?: string; message?: string; provider?: SpeechProviderId }>(
      '/api/v1/sessions/preflight',
      {
        method: 'POST',
        body: JSON.stringify(params)
      }
    );
  }

  public listProfiles() {
    return this.request<{
      activeProfileId: string;
      profiles: Array<{ id: string; name: string; workspaceRoot: string; createdAt: string }>;
    }>('/api/v1/profiles');
  }

  public createProfile(name: string) {
    return this.request<{
      profile: { id: string; name: string; workspaceRoot: string; createdAt: string };
      profiles: Array<{ id: string; name: string; workspaceRoot: string; createdAt: string }>;
    }>('/api/v1/profiles', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
  }

  public async switchProfile(profileId: string, workspaceRoot = '') {
    if (window.nomeDesktop) {
      const res = await window.nomeDesktop.switchProfile(profileId, workspaceRoot);
      this.updateConnection({ url: res.url, token: res.token, workspaceRoot: res.workspaceRoot });
      return { activeProfileId: res.profileId, workspaceRoot: res.workspaceRoot };
    }
    const res = await this.request<{
      activeProfileId: string;
      workspaceRoot: string;
      profiles: Array<{ id: string; name: string; workspaceRoot: string; createdAt: string }>;
    }>('/api/v1/profiles/switch', {
      method: 'POST',
      body: JSON.stringify({ profileId })
    });
    this.updateConnection({ workspaceRoot: res.workspaceRoot });
    return { activeProfileId: res.activeProfileId, workspaceRoot: res.workspaceRoot };
  }

  public async transcribe(params: {
    simulatedTranscript?: string;
    pcm16Base64?: string;
    durationMs?: number;
    mode?: DictationMode;
    language?: DictationLanguage;
    provider?: SpeechProviderId;
    targetApp?: string;
  }): Promise<DictationResult> {
    const res = await this.request<{ result: DictationResult }>('/api/v1/sessions/transcribe', {
      method: 'POST',
      body: JSON.stringify(params)
    });
    return res.result;
  }

  public exportScopedData(scope: 'history' | 'dictionary' | 'memos' | 'all') {
    return this.request<{ scope: string; filePath: string; exportedAt: string }>('/api/v1/data/export', {
      method: 'POST',
      body: JSON.stringify({ scope })
    });
  }

  public deleteScopedData(scope: 'history' | 'dictionary' | 'memos') {
    return this.request<{ scope: string; deletedCount: number }>('/api/v1/data/delete', {
      method: 'POST',
      body: JSON.stringify({ scope })
    });
  }

  public getDiagnostics() {
    return this.request<{
      remoteUploadEnabled: false;
      buildVersion: string;
      eventCount: number;
      events: unknown[];
    }>('/api/v1/diagnostics');
  }

  public async getPermissions(): Promise<PermissionStatus> {
    if (window.nomeDesktop) return window.nomeDesktop.getPermissions();
    return { microphone: 'granted', accessibility: 'granted', platform: 'darwin' };
  }

  public async requestPermission(pane: 'microphone' | 'accessibility'): Promise<PermissionStatus> {
    if (window.nomeDesktop) return window.nomeDesktop.requestPermission(pane);
    return { microphone: 'granted', accessibility: 'granted', platform: 'darwin' };
  }

  public async getFnWatcherStatus(): Promise<{ active: boolean; reason: string }> {
    if (window.nomeDesktop) return window.nomeDesktop.getFnWatcherStatus();
    return { active: true, reason: 'browser_preview' };
  }

  public async requestFnAccess(): Promise<{ status: { active: boolean; reason: string }; permissions: PermissionStatus }> {
    if (window.nomeDesktop) return window.nomeDesktop.requestFnAccess();
    return {
      status: { active: true, reason: 'browser_preview' },
      permissions: { microphone: 'granted', accessibility: 'granted', platform: 'darwin' }
    };
  }

  public async listAudioDevices(): Promise<AudioDeviceInfo[]> {
    if (window.nomeDesktop) return window.nomeDesktop.listAudioDevices();
    return [{ id: 'system-default', name: 'System Default Microphone', isDefault: true }];
  }

  public async copyText(text: string): Promise<void> {
    if (window.nomeDesktop) {
      await window.nomeDesktop.copyText(text);
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
    }
  }
}

export const nomeApi = new NomeApiClient();
