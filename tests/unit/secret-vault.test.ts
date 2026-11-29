import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SecretVault, type SafeStorageLike } from '../../app/electron/secretVault';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

function createMockSafeStorage(available = true): SafeStorageLike {
  return {
    isEncryptionAvailable: () => available,
    encryptString: (plain) => Buffer.from(`ENC_V1:${Buffer.from(plain, 'utf8').toString('hex')}`, 'utf8'),
    decryptString: (buf) => {
      const str = buf.toString('utf8');
      if (!str.startsWith('ENC_V1:')) throw new Error('Invalid cipher');
      return Buffer.from(str.slice('ENC_V1:'.length), 'hex').toString('utf8');
    }
  };
}

describe('Unit 7: OS-Protected BYO API Key Vault (U28)', () => {
  it('encrypts BYO API keys on disk, isolates per profile, and revokes immediately on clear', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-vault-test-'));
    tempDirs.push(dir);
    const vaultFile = path.join(dir, 'keys.enc.json');
    const vault = new SecretVault(vaultFile, createMockSafeStorage(true));

    const fakeSecret = 'gsk_test_998877665544332211';
    vault.setKey('prof-a', 'groq', fakeSecret);

    // Raw file on disk must NEVER contain plaintext secret
    const rawOnDisk = fs.readFileSync(vaultFile, 'utf8');
    expect(rawOnDisk).not.toContain(fakeSecret);

    expect(vault.getKey('prof-a', 'groq')).toBe(fakeSecret);
    expect(vault.getKey('prof-b', 'groq')).toBeNull();

    // Clearing revokes access immediately
    vault.clearKey('prof-a', 'groq');
    expect(vault.getKey('prof-a', 'groq')).toBeNull();
  });

  it('refuses plaintext fallback when OS encryption is unavailable', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nome-vault-unavail-'));
    tempDirs.push(dir);
    const vault = new SecretVault(path.join(dir, 'keys.enc.json'), createMockSafeStorage(false));
    expect(() => vault.setKey('default', 'openai', 'sk-test-secret')).toThrow(/unavailable/i);
  });
});
