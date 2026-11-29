import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { NOME_BRAND, OFFICIAL_MASCOT_FILES, STARTER_WORKSPACES } from '../../shared/brand';
import { DIAGNOSTIC_ALLOWED_FIELDS } from '../../shared/types';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Unit 1: Nome. Brand Tokens, Assets, and Contracts', () => {
  it('meets WCAG 2.2 AA contrast requirements on core and extension tokens (D-005, N09)', () => {
    expect(contrastRatio('#FFFFFF', NOME_BRAND.colors.primaryCtaAa)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(NOME_BRAND.colors.primaryTextAa, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(NOME_BRAND.colors.textMain, NOME_BRAND.colors.bgCanvas)).toBeGreaterThanOrEqual(19);
    expect(contrastRatio(NOME_BRAND.colors.bgCanvas, NOME_BRAND.colors.surfaceOverlayDark)).toBeGreaterThanOrEqual(16);
    expect(contrastRatio(NOME_BRAND.colors.borderInteractive, '#FFFFFF')).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(NOME_BRAND.colors.badgeVoiceText, NOME_BRAND.colors.badgeVoiceBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(NOME_BRAND.colors.badgeAiText, NOME_BRAND.colors.badgeAiBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(NOME_BRAND.colors.badgeDoneText, NOME_BRAND.colors.badgeDoneBg)).toBeGreaterThanOrEqual(4.5);
  });

  it('defines the 4 Full English starter Workspaces with exact Nome. pastels (N01, D-013)', () => {
    expect(STARTER_WORKSPACES.map((w) => w.slug)).toEqual([
      'weekly-team-sync',
      'product-plans-design',
      'reviews-reports',
      'idea-exploration'
    ]);
    expect(STARTER_WORKSPACES.map((w) => w.bgHex)).toEqual([
      '#F0EEFF',
      '#EAF4FE',
      '#FEF6EC',
      '#F4F4F3'
    ]);
  });

  it('ships the official .Nome. logo PNG and all 10 verified mascot SVGs (D-014)', () => {
    const repoRoot = path.resolve(__dirname, '../..');
    expect(fs.existsSync(path.join(repoRoot, 'assets/brand/nome-logo.png'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, 'app/public/brand/nome-logo.png'))).toBe(true);
    for (const file of OFFICIAL_MASCOT_FILES) {
      expect(fs.existsSync(path.join(repoRoot, 'assets/brand/mascots', file))).toBe(true);
      expect(fs.existsSync(path.join(repoRoot, 'app/public/brand/mascots', file))).toBe(true);
    }
  });

  it('keeps the diagnostic allowlist strictly free of user content fields (U23)', () => {
    const forbidden = ['rawText', 'cleanText', 'bodyMarkdown', 'filePath', 'clipboard', 'windowTitle', 'dictionaryTerms'];
    for (const bad of forbidden) {
      expect(DIAGNOSTIC_ALLOWED_FIELDS as readonly string[]).not.toContain(bad);
    }
  });
});
