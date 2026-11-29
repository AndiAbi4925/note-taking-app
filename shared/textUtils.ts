/**
 * Derives a clean, human-readable Memo title from dictated text without slicing words in half.
 */
export function deriveMemoTitleFromText(text: string, maxLength = 60): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return 'Voice Dictation Memo';
  }

  const firstSentence = normalized.split(/[.!?\n]/)[0]?.trim() || normalized;
  if (firstSentence.length <= maxLength) {
    return firstSentence;
  }

  const slice = firstSentence.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  const boundaryTrimmed = lastSpace >= Math.floor(maxLength * 0.5) ? slice.slice(0, lastSpace) : slice;
  const cleaned = boundaryTrimmed.replace(/[,;:\-]+$/, '').trim();
  return cleaned || 'Voice Dictation Memo';
}
