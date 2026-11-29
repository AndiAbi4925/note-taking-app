import type { DictationLanguage, DictationMode } from '../../../shared/types';

export interface CleanupOptions {
  mode: DictationMode;
  language: DictationLanguage;
  dictionaryTerms?: string[];
}

export interface CleanupOutput {
  rawText: string;
  cleanText: string;
  selectedText: string;
  appliedDictionaryTerms: string[];
  hadBacktrackCorrection: boolean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Restores exact casing and spelling of active Personal Dictionary terms strictly
 * on token boundaries (never corrupting substrings inside longer words) (U18).
 */
export function applyDictionaryTerms(
  text: string,
  terms: string[] = []
): { text: string; applied: string[] } {
  let out = text;
  const applied: string[] = [];

  // Sort longer terms first so multi-word phrases win over shorter sub-terms
  const sorted = [...terms]
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .sort((a, b) => b.length - a.length);

  for (const term of sorted) {
    // Allow matching spoken camelCase split into spaces (e.g., "process invoice" -> "processInvoice")
    const spacedVariant = term.replace(/([a-z])([A-Z])/g, '$1 $2');
    const patterns = spacedVariant !== term ? [term, spacedVariant] : [term];

    for (const pat of patterns) {
      const re = new RegExp(`(?<![A-Za-z0-9_])${escapeRegExp(pat)}(?![A-Za-z0-9_])`, 'gi');
      if (re.test(out)) {
        out = out.replace(re, term);
        if (!applied.includes(term)) applied.push(term);
      }
    }
  }

  return { text: out, applied };
}

/**
 * Deterministic Clean vs Verbatim speech cleanup pipeline (U10, U11, FX-01..FX-05, FX-09, FX-10).
 * Never executes spoken instructions and never strips numbers, amounts, URLs, negations, or conditionals.
 */
export function runCleanupPipeline(rawInput: string, options: CleanupOptions): CleanupOutput {
  const rawNormalized = rawInput.replace(/\s+/g, ' ').trim();
  if (!rawNormalized) {
    return {
      rawText: '',
      cleanText: '',
      selectedText: '',
      appliedDictionaryTerms: [],
      hadBacktrackCorrection: false
    };
  }

  // Verbatim: preserve spoken fillers & self-corrections; apply exact dictionary terms & basic punctuation
  const verbatimDict = applyDictionaryTerms(rawNormalized, options.dictionaryTerms);
  const verbatimText = ensureSentenceEnding(capitalizeFirst(verbatimDict.text));

  // Clean mode: resolve explicit spoken backtrack corrections + strip hesitation fillers
  let working = rawNormalized;
  let hadBacktrackCorrection = false;

  // 1a. Bilingual day/time backtrack: "hari Kamis, eh Jumat" -> "hari Jumat"
  const idDayBacktrack = /\bhari\s+(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\s*,?\s*\b(?:eh|maksudnya|bukan|sorry)\b\s*,?\s*(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)\b/gi;
  if (idDayBacktrack.test(working)) {
    hadBacktrackCorrection = true;
    working = working.replace(idDayBacktrack, 'hari $2');
  }

  // 1b. English day backtrack: "on Thursday, uh Friday" / "Thursday, I mean Friday" -> "on Friday" / "Friday"
  const enDayBacktrack = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*,?\s*\b(?:uh|um|eh|actually|sorry|i mean)\b\s*,?\s*(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/gi;
  if (enDayBacktrack.test(working)) {
    hadBacktrackCorrection = true;
    working = working.replace(enDayBacktrack, '$2');
  }

  // 2. Strip standalone hesitation fillers (never touch words inside identifiers or negations)
  working = working.replace(/(^|\s)(?:uh+|um+|erm+|hmm+|anu+|emm+)(?=[\s,.!?]|$)/gi, '$1');
  working = working.replace(/(^|\s)eh(?=\s*,|\s+|$)/gi, '$1');

  // 3. Clean up orphaned commas and extra whitespace
  working = working
    .replace(/\s+,/g, ',')
    .replace(/,\s*,+/g, ',')
    .replace(/^\s*,\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();

  const cleanDict = applyDictionaryTerms(working, options.dictionaryTerms);
  const cleanText = ensureSentenceEnding(capitalizeFirst(cleanDict.text));

  return {
    rawText: verbatimText,
    cleanText,
    selectedText: options.mode === 'verbatim' ? verbatimText : cleanText,
    appliedDictionaryTerms: cleanDict.applied,
    hadBacktrackCorrection
  };
}

function capitalizeFirst(str: string): string {
  if (!str) return str;
  // Do not force uppercase if the text starts with a camelCase code identifier (e.g. processInvoice)
  const firstToken = str.split(/\s+/)[0] ?? '';
  if (/^[a-z]+[A-Z]/.test(firstToken) || firstToken.includes('_')) {
    return str;
  }
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function ensureSentenceEnding(str: string): string {
  if (!str) return str;
  if (/[.!?]$/.test(str)) return str;
  return `${str}.`;
}
