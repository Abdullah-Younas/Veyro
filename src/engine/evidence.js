import { sentenceFor, uniqueBy } from './utils/text.js';

export function makeEvidence(text, index, category, confidence, polarity, explanation, extra = {}) {
  return {
    category,
    text: sentenceFor(text, index),
    matchedText: extra.matchedText ?? null,
    confidence,
    polarity,
    explanation,
    index,
    ...extra
  };
}

export function finalizeEvidence(items) {
  return uniqueBy(items, (item) => `${item.category}|${item.text.toLowerCase()}|${String(item.matchedText ?? '').toLowerCase()}|${item.polarity}`)
    .map(({ index, ...item }) => item);
}
