import { contextBridge, ipcRenderer } from 'electron';
import type { AudioDeviceInfo, PermissionStatus, SpeechProviderId, TargetSnapshot } from '../../shared/types';

export interface FnWatcherStatus {
  active: boolean;
  reason: string;
}

export interface FloatingHudPayload {
  state: string;
  message: string;
  elapsedSec: number;
  rmsLevel: number;
  external: boolean;
}

export interface NomeDesktopBridge {
  getGatewayInfo: () => Promise<{
    url: string;
    token: string;
    workspaceRoot: string;
    platform: string;
    arch: string;
    version: string;
    shortcutsPaused: boolean;
  }>;
  getPermissions: () => Promise<PermissionStatus>;
  requestPermission: (pane: 'microphone' | 'accessibility') => Promise<PermissionStatus>;
  getFnWatcherStatus: () => Promise<FnWatcherStatus>;
  requestFnAccess: () => Promise<{ status: FnWatcherStatus; permissions: PermissionStatus }>;
  updateFloatingHud: (payload: FloatingHudPayload) => Promise<{ ok: boolean }>;
  revealWindow: () => Promise<{ ok: boolean }>;
  listAudioDevices: () => Promise<AudioDeviceInfo[]>;
  captureTargetSnapshot: () => Promise<TargetSnapshot | null>;
  insertPlainText: (text: string) => Promise<{ status: string; detail?: string }>;
  copyText: (text: string) => Promise<{ ok: boolean }>;
  pickFolder: () => Promise<{ canceled: boolean; workspaceRoot: string; url?: string; token?: string }>;
  openFolder: (targetPath?: string) => Promise<{ ok: boolean }>;
  openOsSettings: (pane: 'microphone' | 'accessibility') => Promise<{ ok: boolean; link: string }>;
  saveProviderKey: (provider: SpeechProviderId, key: string) => Promise<{ ok: boolean; hasKey: boolean }>;
  clearProviderKey: (provider: SpeechProviderId) => Promise<{ ok: boolean }>;
  toggleShortcutsPaused: () => Promise<{ shortcutsPaused: boolean }>;
  syncShortcuts: (ptt: string, handsFree: string) => Promise<{ ok: boolean; registeredAccelerator: string }>;
  switchProfile: (profileId: string, workspaceRoot: string) => Promise<{
    ok: boolean;
    profileId: string;
    workspaceRoot: string;
    url: string;
    token: string;
  }>;
  setLaunchAtLogin: (enabled: boolean) => Promise<{ ok: boolean }>;
  onGlobalDictateTrigger: (cb: (payload: { trigger: string; external?: boolean }) => void) => () => void;
  onFnWatcherStatus: (cb: (status: FnWatcherStatus) => void) => () => void;
  onNavigate: (cb: (target: string) => void) => () => void;
  onShortcutsPaused: (cb: (paused: boolean) => void) => () => void;
}

const api: NomeDesktopBridge = {
  getGatewayInfo: () => ipcRenderer.invoke('nome:gateway-info'),
  getPermissions: () => ipcRenderer.invoke('nome:permissions'),
  requestPermission: (pane) => ipcRenderer.invoke('nome:request-permission', pane),
  getFnWatcherStatus: () => ipcRenderer.invoke('nome:fn-watcher-status'),
  requestFnAccess: () => ipcRenderer.invoke('nome:request-fn-access'),
  updateFloatingHud: (payload) => ipcRenderer.invoke('nome:update-floating-hud', payload),
  revealWindow: () => ipcRenderer.invoke('nome:reveal-window'),
  listAudioDevices: () => ipcRenderer.invoke('nome:devices'),
  captureTargetSnapshot: () => ipcRenderer.invoke('nome:snapshot-target'),
  insertPlainText: (text) => ipcRenderer.invoke('nome:insert-text', text),
  copyText: (text) => ipcRenderer.invoke('nome:copy-text', text),
  pickFolder: () => ipcRenderer.invoke('nome:pick-folder'),
  openFolder: (targetPath) => ipcRenderer.invoke('nome:open-folder', targetPath),
  openOsSettings: (pane) => ipcRenderer.invoke('nome:open-os-settings', pane),
  saveProviderKey: (provider, key) => ipcRenderer.invoke('nome:save-provider-key', provider, key),
  clearProviderKey: (provider) => ipcRenderer.invoke('nome:clear-provider-key', provider),
  toggleShortcutsPaused: () => ipcRenderer.invoke('nome:toggle-shortcuts-paused'),
  syncShortcuts: (ptt, handsFree) => ipcRenderer.invoke('nome:sync-shortcuts', ptt, handsFree),
  switchProfile: (profileId, workspaceRoot) => ipcRenderer.invoke('nome:switch-profile', profileId, workspaceRoot),
  setLaunchAtLogin: (enabled) => ipcRenderer.invoke('nome:set-launch-at-login', enabled),
  onGlobalDictateTrigger: (cb) => {
    const listener = (_e: Electron.IpcRendererEvent, payload: { trigger: string; external?: boolean }) => cb(payload);
    ipcRenderer.on('nome:global-dictate-trigger', listener);
    return () => ipcRenderer.removeListener('nome:global-dictate-trigger', listener);
  },
  onFnWatcherStatus: (cb) => {
    const listener = (_e: Electron.IpcRendererEvent, status: FnWatcherStatus) => cb(status);
    ipcRenderer.on('nome:fn-watcher-status', listener);
    return () => ipcRenderer.removeListener('nome:fn-watcher-status', listener);
  },
  onNavigate: (cb) => {
    const listener = (_e: Electron.IpcRendererEvent, target: string) => cb(target);
    ipcRenderer.on('nome:navigate', listener);
    return () => ipcRenderer.removeListener('nome:navigate', listener);
  },
  onShortcutsPaused: (cb) => {
    const listener = (_e: Electron.IpcRendererEvent, paused: boolean) => cb(paused);
    ipcRenderer.on('nome:shortcuts-paused', listener);
    return () => ipcRenderer.removeListener('nome:shortcuts-paused', listener);
  }
};

contextBridge.exposeInMainWorld('nomeDesktop', api);
