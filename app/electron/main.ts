import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  safeStorage,
  session,
  shell,
  systemPreferences,
  Tray
} from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PermissionStatus, SpeechProviderId } from '../../shared/types';
import { startLocalGateway, type RunningGateway } from '../../server/src/gateway';
import { getOsSettingsDeepLink, PlatformNativeBridge } from '../../native/win-helper/platformBridge';
import { SecretVault } from './secretVault';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let gateway: RunningGateway | null = null;
let shortcutsPaused = false;
let isQuitting = false;
let activeProfileId = 'default';
let currentWorkspaceRoot = path.join(os.homedir(), 'Documents', 'Nome');
let currentPttLabel = process.platform === 'win32' ? 'Ctrl+Win' : 'Fn';
let currentAccelerator = process.platform === 'darwin' ? 'CommandOrControl+Shift+Space' : 'Control+Alt+Space';

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'nome-bootstrap.json');
}

function loadBootstrapRoot(): string {
  if (process.env.NOME_DATA_DIR?.trim()) {
    return process.env.NOME_DATA_DIR.trim();
  }
  try {
    const cfg = JSON.parse(fs.readFileSync(getConfigPath(), 'utf8')) as { workspaceRoot?: string };
    if (cfg.workspaceRoot && cfg.workspaceRoot.trim()) return cfg.workspaceRoot;
  } catch {
    // Use default ~/Documents/Nome
  }
  return path.join(os.homedir(), 'Documents', 'Nome');
}

function saveBootstrapRoot(root: string): void {
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify({ workspaceRoot: root }, null, 2), 'utf8');
}

function resolveMacHelperPath(): string {
  const packaged = path.join(process.resourcesPath, 'native', 'nome-macos-helper');
  if (fs.existsSync(packaged)) return packaged;
  return path.resolve(__dirname, '../../../native/macos-helper/bin/nome-macos-helper');
}

function resolveWinHelperPath(): string {
  const packaged = path.join(process.resourcesPath, 'native', 'NomeWinHelper.ps1');
  if (fs.existsSync(packaged)) return packaged;
  return path.resolve(__dirname, '../../../native/win-helper/NomeWinHelper.ps1');
}

function resolveAppIconPath(): string | undefined {
  const candidates = [
    path.resolve(__dirname, '../../../dist/brand/app-icon.png'),
    path.resolve(__dirname, '../../../assets/brand/app-icon.png')
  ];
  return candidates.find((p) => fs.existsSync(p));
}

/**
 * Generates an 18x18 RGBA compact Nome. coral recording orb (#FF5347 with #FFFFFF center dot)
 * for the macOS Menu Bar and Windows System Tray (per Brand Guidelines Section 4.1).
 */
function createTrayOrbIcon(): Electron.NativeImage {
  const size = 18;
  const buf = Buffer.alloc(size * size * 4);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * size + x) * 4;
      if (dist <= 2.4) {
        // White center dot (#FFFFFF)
        buf[idx] = 255;
        buf[idx + 1] = 255;
        buf[idx + 2] = 255;
        buf[idx + 3] = 255;
      } else if (dist <= 7.8) {
        // Core Nome. coral (#FF5347) in BGRA on Windows/macOS createFromBitmap
        // createFromBuffer expects BGRA
        buf[idx] = 0x47;
        buf[idx + 1] = 0x53;
        buf[idx + 2] = 0xff;
        buf[idx + 3] = 255;
      } else {
        buf[idx + 3] = 0;
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

function toElectronAccelerator(rawShortcut: string): string {
  const defaultAccel = process.platform === 'darwin' ? 'CommandOrControl+Shift+Space' : 'Control+Alt+Space';
  const cleaned = rawShortcut.trim();
  if (!cleaned || /^fn(\+space)?$/i.test(cleaned) || /^ctrl\+win(\+space)?$/i.test(cleaned)) {
    return defaultAccel;
  }
  const normalized = cleaned
    .replace(/\bCmd\b/gi, 'CommandOrControl')
    .replace(/\bCommand\b/gi, 'CommandOrControl')
    .replace(/\bCtrl\b/gi, 'Control')
    .replace(/\bOption\b/gi, 'Alt')
    .replace(/\bOpt\b/gi, 'Alt')
    .replace(/\bWin\b/gi, 'Super');
  return normalized.includes('+') ? normalized : defaultAccel;
}

function registerGlobalShortcuts(): string {
  globalShortcut.unregisterAll();
  if (shortcutsPaused) return '';
  const fallbackAccel = process.platform === 'darwin' ? 'CommandOrControl+Shift+Space' : 'Control+Alt+Space';
  const targetAccel = currentAccelerator || fallbackAccel;
  try {
    const ok = globalShortcut.register(targetAccel, () => {
      mainWindow?.webContents.send('nome:global-dictate-trigger', { trigger: 'hotkey' });
    });
    if (ok) return targetAccel;
  } catch {
    // Fall back to default cross-platform accelerator
  }
  if (targetAccel !== fallbackAccel) {
    try {
      const ok = globalShortcut.register(fallbackAccel, () => {
        mainWindow?.webContents.send('nome:global-dictate-trigger', { trigger: 'hotkey' });
      });
      if (ok) return fallbackAccel;
    } catch {
      // Non-fatal if OS rejects global shortcut
    }
  }
  return '';
}

function updateTrayMenu(): void {
  if (!tray) return;
  const pttLabel =
    currentPttLabel && currentAccelerator && !currentPttLabel.includes(currentAccelerator)
      ? `${currentPttLabel} / ${currentAccelerator.replace('CommandOrControl', 'Cmd')}`
      : currentPttLabel || (process.platform === 'win32' ? 'Ctrl+Win' : 'Fn / Cmd+Shift+Space');
  const menu = Menu.buildFromTemplate([
    { label: 'Nome. Voice - Ready', enabled: false },
    { type: 'separator' },
    {
      label: `Start Dictation (${pttLabel})`,
      click: () => {
        showMainWindow();
        mainWindow?.webContents.send('nome:global-dictate-trigger', { trigger: 'tray' });
      }
    },
    {
      label: shortcutsPaused ? 'Resume Global Shortcut' : 'Pause Global Shortcut',
      click: () => {
        shortcutsPaused = !shortcutsPaused;
        registerGlobalShortcuts();
        updateTrayMenu();
        mainWindow?.webContents.send('nome:shortcuts-paused', shortcutsPaused);
      }
    },
    { type: 'separator' },
    {
      label: 'Open Workspaces & Memos',
      click: () => {
        showMainWindow();
        mainWindow?.webContents.send('nome:navigate', 'workspaces');
      }
    },
    {
      label: 'New Memo',
      click: () => {
        showMainWindow();
        mainWindow?.webContents.send('nome:navigate', 'new-memo');
      }
    },
    {
      label: 'Settings',
      click: () => {
        showMainWindow();
        mainWindow?.webContents.send('nome:navigate', 'settings');
      }
    },
    { type: 'separator' },
    {
      label: 'Quit Nome.',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);
  tray.setContextMenu(menu);
}

function showMainWindow(): void {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createMainWindow(): void {
  const iconPath = resolveAppIconPath();
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#F8F7F3',
    title: 'Nome. Desktop - Voice & Local Memos',
    ...(iconPath ? { icon: iconPath } : {}),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (process.env.NOME_SMOKE_HEADLESS === '1') {
      console.log('NOME_SMOKE_READY: window and loopback gateway initialized cleanly.');
      isQuitting = true;
      setTimeout(() => app.quit(), 400);
      return;
    }
    mainWindow?.show();
  });

  // U01: Closing the main window hides to Menu Bar / System Tray without quitting
  mainWindow.on('close', (event) => {
    if (!isQuitting && process.env.NOME_SMOKE_HEADLESS !== '1') {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  const devUrl = process.env.NOME_DEV_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    const distIndex = path.resolve(__dirname, '../../../dist/index.html');
    void mainWindow.loadFile(distIndex);
  }
}

async function bootGateway(workspaceRoot: string, vault: SecretVault): Promise<void> {
  if (gateway) {
    await gateway.close();
  }
  currentWorkspaceRoot = workspaceRoot;
  gateway = await startLocalGateway({
    workspaceRoot,
    profileId: activeProfileId,
    buildVersion: app.getVersion(),
    getProviderApiKey: (provider: SpeechProviderId) => vault.getKey(activeProfileId, provider)
  });
  gateway.service.memos.seedStarterMemoIfEmpty();
}

function mapDarwinMicStatus(raw: string): PermissionStatus['microphone'] {
  if (raw === 'granted') return 'granted';
  if (raw === 'denied' || raw === 'restricted') return 'denied';
  if (raw === 'not-determined') return 'not_determined';
  return 'unknown';
}

async function getLivePermissions(nativeBridge: PlatformNativeBridge): Promise<PermissionStatus> {
  if (process.platform === 'darwin') {
    const micRaw = systemPreferences.getMediaAccessStatus('microphone');
    const axTrusted = systemPreferences.isTrustedAccessibilityClient(false);
    return {
      microphone: mapDarwinMicStatus(micRaw),
      accessibility: axTrusted ? 'granted' : 'denied',
      platform: 'darwin'
    };
  }
  return nativeBridge.getPermissions();
}

app.setName('Nome. Desktop');

app.whenReady().then(async () => {
  const iconPath = resolveAppIconPath();
  if (process.platform === 'darwin' && app.dock && iconPath) {
    const dockImg = nativeImage.createFromPath(iconPath);
    if (!dockImg.isEmpty()) {
      app.dock.setIcon(dockImg);
    }
  }

  // Ensure Chromium Web Audio / MediaDevices requests trigger macOS TCC prompt instead of failing silently
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    if (permission === 'media') {
      if (process.platform === 'darwin') {
        return systemPreferences.getMediaAccessStatus('microphone') !== 'denied';
      }
      return true;
    }
    return false;
  });

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'media') {
      if (process.platform === 'darwin') {
        const current = systemPreferences.getMediaAccessStatus('microphone');
        if (current === 'granted') {
          callback(true);
          return;
        }
        if (current === 'not-determined') {
          void systemPreferences
            .askForMediaAccess('microphone')
            .then((granted) => callback(granted))
            .catch(() => callback(false));
          return;
        }
        callback(false);
        return;
      }
      callback(true);
      return;
    }
    callback(false);
  });

  const vault = new SecretVault(path.join(app.getPath('userData'), 'keys.enc.json'), safeStorage);
  const nativeBridge = new PlatformNativeBridge({
    macHelperPath: resolveMacHelperPath(),
    winHelperPath: resolveWinHelperPath()
  });

  await bootGateway(loadBootstrapRoot(), vault);
  const initialStg = gateway?.service.getSettings();
  if (initialStg) {
    currentPttLabel = initialStg.pushToTalkShortcut;
    currentAccelerator = toElectronAccelerator(currentPttLabel);
  }

  tray = new Tray(createTrayOrbIcon());
  tray.setToolTip('Nome. Desktop - Voice & Local Memos');
  tray.on('click', () => showMainWindow());
  updateTrayMenu();
  registerGlobalShortcuts();

  ipcMain.handle('nome:gateway-info', () => ({
    url: gateway?.url ?? '',
    token: gateway?.token ?? '',
    workspaceRoot: currentWorkspaceRoot,
    platform: process.platform,
    arch: process.arch,
    version: app.getVersion(),
    shortcutsPaused
  }));

  ipcMain.handle('nome:permissions', () => getLivePermissions(nativeBridge));

  ipcMain.handle('nome:request-permission', async (_e, pane: 'microphone' | 'accessibility') => {
    if (process.platform === 'darwin') {
      if (pane === 'microphone') {
        const before = systemPreferences.getMediaAccessStatus('microphone');
        if (before === 'not-determined') {
          await systemPreferences.askForMediaAccess('microphone');
        }
        const after = systemPreferences.getMediaAccessStatus('microphone');
        if (after !== 'granted') {
          const link = getOsSettingsDeepLink(process.platform, 'microphone');
          if (link) await shell.openExternal(link);
        }
      } else if (pane === 'accessibility') {
        // Passing true triggers the macOS Accessibility prompt and registers Nome in Privacy & Security -> Accessibility
        const trusted = systemPreferences.isTrustedAccessibilityClient(true);
        if (!trusted) {
          const link = getOsSettingsDeepLink(process.platform, 'accessibility');
          if (link) await shell.openExternal(link);
        }
      }
    } else {
      const link = getOsSettingsDeepLink(process.platform, pane);
      if (link) await shell.openExternal(link);
    }
    return getLivePermissions(nativeBridge);
  });

  ipcMain.handle('nome:devices', () => nativeBridge.listAudioDevices());
  ipcMain.handle('nome:snapshot-target', () => nativeBridge.captureTargetSnapshot());
  ipcMain.handle('nome:insert-text', (_e, text: string) => nativeBridge.insertPlainText(text));

  ipcMain.handle('nome:copy-text', (_e, text: string) => {
    clipboard.writeText(text);
    return { ok: true };
  });

  ipcMain.handle('nome:pick-folder', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: currentWorkspaceRoot,
      title: 'Choose Local Folder for Nome. Memos'
    });
    if (res.canceled || res.filePaths.length === 0) return { canceled: true, workspaceRoot: currentWorkspaceRoot };
    const picked = res.filePaths[0];
    saveBootstrapRoot(picked);
    await bootGateway(picked, vault);
    return {
      canceled: false,
      workspaceRoot: picked,
      url: gateway?.url ?? '',
      token: gateway?.token ?? ''
    };
  });

  ipcMain.handle('nome:open-folder', async (_e, targetPath?: string) => {
    const dir = targetPath || currentWorkspaceRoot;
    await shell.openPath(dir);
    return { ok: true };
  });

  ipcMain.handle('nome:open-os-settings', async (_e, pane: 'microphone' | 'accessibility') => {
    if (process.platform === 'darwin') {
      if (pane === 'microphone' && systemPreferences.getMediaAccessStatus('microphone') === 'not-determined') {
        const granted = await systemPreferences.askForMediaAccess('microphone');
        if (granted) {
          return { ok: true, link: '' };
        }
      } else if (pane === 'accessibility' && !systemPreferences.isTrustedAccessibilityClient(false)) {
        systemPreferences.isTrustedAccessibilityClient(true);
      }
    }
    const link = getOsSettingsDeepLink(process.platform, pane);
    if (link) await shell.openExternal(link);
    return { ok: Boolean(link), link };
  });

  ipcMain.handle('nome:save-provider-key', (_e, provider: SpeechProviderId, key: string) => {
    vault.setKey(activeProfileId, provider, key);
    return { ok: true, hasKey: Boolean(vault.getKey(activeProfileId, provider)) };
  });

  ipcMain.handle('nome:clear-provider-key', (_e, provider: SpeechProviderId) => {
    vault.clearKey(activeProfileId, provider);
    return { ok: true };
  });

  ipcMain.handle('nome:toggle-shortcuts-paused', () => {
    shortcutsPaused = !shortcutsPaused;
    registerGlobalShortcuts();
    updateTrayMenu();
    return { shortcutsPaused };
  });

  ipcMain.handle('nome:sync-shortcuts', (_e, ptt: string, _handsFree: string) => {
    currentPttLabel = ptt?.trim() || currentPttLabel;
    currentAccelerator = toElectronAccelerator(currentPttLabel);
    const registeredAccelerator = registerGlobalShortcuts();
    updateTrayMenu();
    return { ok: Boolean(registeredAccelerator) || shortcutsPaused, registeredAccelerator };
  });

  ipcMain.handle('nome:switch-profile', (_e, profileId: string) => {
    if (!gateway) {
      throw new Error('Gateway not ready');
    }
    const switched = gateway.service.switchProfile(profileId);
    activeProfileId = switched.id;
    currentWorkspaceRoot = switched.workspaceRoot;
    const stg = gateway.service.getSettings();
    currentPttLabel = stg.pushToTalkShortcut;
    currentAccelerator = toElectronAccelerator(currentPttLabel);
    registerGlobalShortcuts();
    updateTrayMenu();
    return {
      ok: true,
      profileId: switched.id,
      workspaceRoot: switched.workspaceRoot,
      url: gateway.url,
      token: gateway.token
    };
  });

  ipcMain.handle('nome:set-launch-at-login', (_e, enabled: boolean) => {
    try {
      app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  createMainWindow();

  app.on('activate', () => showMainWindow());
});

app.on('before-quit', async () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
  if (gateway) {
    await gateway.close();
    gateway = null;
  }
});
