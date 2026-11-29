import fs from 'node:fs';
import path from 'node:path';
import type { SpeechProviderId } from '../../shared/types';
import { writeFileAtomic } from '../../server/src/storage/markdownFormat';

export interface SafeStorageLike {
  isEncryptionAvailable(): boolean;
  encryptString(plainText: string): Buffer;
  decryptString(encrypted: Buffer): string;
}

interface EncryptedVaultFile {
  version: 1;
  profileKeys: Record<string, Partial<Record<SpeechProviderId, string>>>;
}

/**
 * OS-protected BYO API key storage (U28).
 * Encrypts user-supplied cloud keys via Electron safeStorage (macOS Keychain / Windows DPAPI).
 * Never writes plaintext API keys to SQLite, Markdown files, logs, or git.
 */
export class SecretVault {
  private readonly vaultPath: string;
  private readonly safeStorage: SafeStorageLike;

  constructor(vaultPath: string, safeStorage: SafeStorageLike) {
    this.vaultPath = vaultPath;
    this.safeStorage = safeStorage;
  }

  private loadFile(): EncryptedVaultFile {
    if (!fs.existsSync(this.vaultPath)) {
      return { version: 1, profileKeys: {} };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.vaultPath, 'utf8')) as EncryptedVaultFile;
      if (parsed && parsed.version === 1 && parsed.profileKeys) return parsed;
    } catch {
      // Corrupt vault resets safely rather than leaking
    }
    return { version: 1, profileKeys: {} };
  }

  private saveFile(data: EncryptedVaultFile): void {
    writeFileAtomic(this.vaultPath, JSON.stringify(data, null, 2));
    try {
      fs.chmodSync(this.vaultPath, 0o600);
    } catch {
      // chmod may be a no-op on Windows
    }
  }

  public setKey(profileId: string, provider: SpeechProviderId, rawApiKey: string): void {
    const trimmed = rawApiKey.trim();
    if (!trimmed) {
      this.clearKey(profileId, provider);
      return;
    }
    if (!this.safeStorage.isEncryptionAvailable()) {
      throw new Error('OS credential encryption (Keychain / DPAPI) is unavailable on this host.');
    }
    const encryptedB64 = this.safeStorage.encryptString(trimmed).toString('base64');
    const data = this.loadFile();
    if (!data.profileKeys[profileId]) data.profileKeys[profileId] = {};
    data.profileKeys[profileId][provider] = encryptedB64;
    this.saveFile(data);
  }

  public getKey(profileId: string, provider: SpeechProviderId): string | null {
    const data = this.loadFile();
    const b64 = data.profileKeys[profileId]?.[provider];
    if (!b64) return null;
    if (!this.safeStorage.isEncryptionAvailable()) return null;
    try {
      return this.safeStorage.decryptString(Buffer.from(b64, 'base64'));
    } catch {
      return null;
    }
  }

  public clearKey(profileId: string, provider: SpeechProviderId): void {
    const data = this.loadFile();
    if (data.profileKeys[profileId]) {
      delete data.profileKeys[profileId][provider];
      this.saveFile(data);
    }
  }

  public clearProfile(profileId: string): void {
    const data = this.loadFile();
    delete data.profileKeys[profileId];
    this.saveFile(data);
  }
}
