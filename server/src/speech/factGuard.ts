import type { FactGuardResult } from '../../../shared/types';

const NUMBER_WORD_RE =
  /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|billion|nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|ratus|ribu|juta|miliar)\b/gi;

const NUMERIC_RE = /(?:rp\.?\s*|\$|€|£)?\d+(?:[.,]\d+)*/gi;
const URL_EMAIL_RE = /\b(?:https?:\/\/\S+|www\.\S+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/gi;
const NEGATION_RE = /\b(?:not|don't|do\s+not|doesn't|didn't|won't|can't|cannot|never|without|tidak|bukan|jangan|tanpa)\b/gi;
const CONDITIONAL_RE = /\b(?:if|unless|provided|jika|kalau|apabila|seandainya)\b/gi;
const CODE_IDENT_RE = /\b(?:[a-z]+[A-Z][A-Za-z0-9]*|[a-z]+_[a-z0-9_]+)\b/g;
const TIME_DATE_RE = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}:\d{2}(?:\s*(?:am|pm|wib|wita|wit|utc))?|\d{1,2}\s*(?:am|pm)|jam\s+(?:satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|dua\s+belas|\d{1,2}))\b/gi;

function extractNormalized(text: string, re: RegExp): string[] {
  const matches = text.match(re) ?? [];
  return matches.map((m) => m.toLowerCase().replace(/\s+/g, ' ').trim()).sort();
}

function multisetDiff(expected: string[], actual: string[]): string[] {
  const counts = new Map<string, number>();
  for (const item of actual) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  const missing: string[] = [];
  for (const item of expected) {
    const c = counts.get(item) ?? 0;
    if (c > 0) {
      counts.set(item, c - 1);
    } else {
      missing.push(item);
    }
  }
  return missing;
}

/**
 * Deterministic Protected-Facts Safety Gate (U12).
 * Detects silent drops or alterations of amounts, numbers, URLs/emails, dates/times,
 * code identifiers, Personal Dictionary terms, negations, and conditionals.
 */
export function evaluateCriticalFacts(
  rawText: string,
  candidateText: string,
  dictionaryTerms: string[] = []
): FactGuardResult {
  const flags: string[] = [];
  const details: string[] = [];

  if (!rawText.trim() || !candidateText.trim()) {
    return {
      safeForAutoInsert: false,
      flags: ['EMPTY_OUTPUT'],
      details: ['Empty transcript output cannot be auto-inserted.']
    };
  }

  // 1. Numeric amounts & currency
  const rawNums = extractNormalized(rawText, NUMERIC_RE);
  const candNums = extractNormalized(candidateText, NUMERIC_RE);
  const missingNums = multisetDiff(rawNums, candNums);
  const extraNums = multisetDiff(candNums, rawNums);
  if (missingNums.length > 0 || extraNums.length > 0) {
    flags.push('AMOUNT_OR_NUMBER_CHANGED');
    details.push(
      `Numeric or currency tokens changed (missing: ${missingNums.join(', ') || 'none'}; added: ${extraNums.join(', ') || 'none'}).`
    );
  }

  // 1b. Spoken number words (e.g. "satu juta", "lima juta", "three")
  const rawNumWords = extractNormalized(rawText, NUMBER_WORD_RE);
  const candNumWords = extractNormalized(candidateText, NUMBER_WORD_RE);
  const missingNumWords = multisetDiff(rawNumWords, candNumWords);
  if (missingNumWords.length > 0 && extraNums.length === 0) {
    flags.push('NUMBER_WORD_DROPPED');
    details.push(`Spoken number words were dropped: ${missingNumWords.join(', ')}.`);
  }

  // 2. URLs and email addresses
  const rawUrls = extractNormalized(rawText, URL_EMAIL_RE);
  const candUrls = extractNormalized(candidateText, URL_EMAIL_RE);
  if (multisetDiff(rawUrls, candUrls).length > 0 || multisetDiff(candUrls, rawUrls).length > 0) {
    flags.push('URL_OR_EMAIL_CHANGED');
    details.push('A URL or email address changed during cleanup.');
  }

  // 3. Negations (critical polarity check)
  const rawNeg = extractNormalized(rawText, NEGATION_RE);
  const candNeg = extractNormalized(candidateText, NEGATION_RE);
  // Allow "bukan" ONLY when it was part of an explicit day backtrack ("hari Kamis, bukan Jumat")
  const hadDayBacktrackBukan = /\bhari\s+\w+\s*,?\s*bukan\s+\w+/i.test(rawText);
  const missingNeg = multisetDiff(rawNeg, candNeg).filter((n) => !(n === 'bukan' && hadDayBacktrackBukan));
  const extraNeg = multisetDiff(candNeg, rawNeg);
  if (missingNeg.length > 0 || extraNeg.length > 0) {
    flags.push('NEGATION_CHANGED');
    details.push(`Negation polarity changed (missing: ${missingNeg.join(', ') || 'none'}; added: ${extraNeg.join(', ') || 'none'}).`);
  }

  // 4. Conditional clauses (if / unless / jika / kalau)
  const rawCond = extractNormalized(rawText, CONDITIONAL_RE);
  const candCond = extractNormalized(candidateText, CONDITIONAL_RE);
  if (multisetDiff(rawCond, candCond).length > 0 || multisetDiff(candCond, rawCond).length > 0) {
    flags.push('CONDITIONAL_CHANGED');
    details.push('A conditional marker (if/unless/jika/kalau) changed during cleanup.');
  }

  // 5. Dates and times
  const rawDates = extractNormalized(rawText, TIME_DATE_RE);
  const candDates = extractNormalized(candidateText, TIME_DATE_RE);
  if (multisetDiff(rawDates, candDates).length > 0) {
    flags.push('DATE_OR_TIME_CHANGED');
    details.push('A date or time expression was altered or dropped.');
  }

  // 6. Code identifiers (camelCase / snake_case)
  const rawCode = (rawText.match(CODE_IDENT_RE) ?? []).sort();
  const candCode = (candidateText.match(CODE_IDENT_RE) ?? []).sort();
  if (multisetDiff(rawCode, candCode).length > 0) {
    flags.push('CODE_IDENTIFIER_CHANGED');
    details.push(`Code identifier altered: ${multisetDiff(rawCode, candCode).join(', ')}.`);
  }

  // 7. Personal Dictionary terms explicitly present in raw input must survive intact
  for (const rawTerm of dictionaryTerms) {
    const term = rawTerm.trim();
    if (!term) continue;
    if (rawText.toLowerCase().includes(term.toLowerCase()) && !candidateText.includes(term)) {
      flags.push('DICTIONARY_TERM_CHANGED');
      details.push(`Dictionary term "${term}" was not preserved cleanly.`);
    }
  }

  return {
    safeForAutoInsert: flags.length === 0,
    flags,
    details
  };
}
