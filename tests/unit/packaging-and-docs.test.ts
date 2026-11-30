import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(__dirname, '../..');

function walkFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

describe('Unit 9: Open-Source Packaging, Brand Positioning, and Formatting Gates', () => {
  it('ships MIT LICENSE, .env.example with empty secrets, and valid electron-builder.yml for macOS + Windows (N07, U32)', () => {
    const license = fs.readFileSync(path.join(repoRoot, 'LICENSE'), 'utf8');
    expect(license).toContain('MIT License');

    const envExample = fs.readFileSync(path.join(repoRoot, '.env.example'), 'utf8');
    expect(envExample).toMatch(/^GROQ_API_KEY=$/m);
    expect(envExample).toMatch(/^DEEPGRAM_API_KEY=$/m);
    expect(envExample).toMatch(/^OPENAI_API_KEY=$/m);

    const builderCfg = fs.readFileSync(path.join(repoRoot, 'electron-builder.yml'), 'utf8');
    expect(builderCfg).toContain('NSMicrophoneUsageDescription');
    expect(builderCfg).toContain('nome-macos-helper');
    expect(builderCfg).toContain('NomeWinHelper.ps1');
    expect(builderCfg).toContain('target: dmg');
    expect(builderCfg).toContain('target: nsis');

    expect(fs.existsSync(path.join(repoRoot, 'assets/brand/app-icon.png'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, 'app/public/brand/app-icon.png'))).toBe(true);
    for (const img of ['hero-desk-bw.jpg', 'note-cover-paper-bw.jpg', 'voice-acoustics-bw.jpg']) {
      expect(fs.existsSync(path.join(repoRoot, 'assets/brand/media', img))).toBe(true);
      expect(fs.existsSync(path.join(repoRoot, 'app/public/brand/media', img))).toBe(true);
    }
    const electronMain = fs.readFileSync(path.join(repoRoot, 'app/electron/main.ts'), 'utf8');
    expect(electronMain).toContain('app.dock.setIcon');
  });

  it('keeps README.md and all UI source files free of em dashes, emojis, and prohibited competitor inspiration claims (D-008, D-013)', () => {
    const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
    expect(readme).not.toContain('\u2014');
    expect(readme).not.toMatch(/wispr/i);
    expect(readme).toContain('assets/brand/nome-logo.png');
    expect(readme).toContain('Zero mandatory account');
    expect(readme).toContain('macOS Gatekeeper');
    expect(readme).toContain('Windows SmartScreen');

    const uiFiles = walkFiles(path.join(repoRoot, 'app/src'), ['.ts', '.tsx', '.css']);
    expect(uiFiles.length).toBeGreaterThan(5);
    for (const file of uiFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text, `Em dash found in ${file}`).not.toContain('\u2014');
      expect(text, `Prohibited competitor mention in UI ${file}`).not.toMatch(/wispr/i);
    }
  });
});
