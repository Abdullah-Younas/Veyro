import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

const SIGNALS = [
  { re: /\b(recruitment agency|staffing agency|recruitment firm|talent agency|executive search firm)\b/gi, value: 'agency_identity', confidence: 0.96 },
  { re: /\b(on behalf of (?:our )?(?:client|partner)|for one of our clients|confidential client|our client is looking for)\b/gi, value: 'client_representation', confidence: 0.88 },
  { re: /\b(we are recruiting for a client|we are hiring on behalf of|placement opportunity)\b/gi, value: 'third_party_recruiting', confidence: 0.86 }
];

export function analyzeStaffingSignals(text) {
  const source = normalizeText(text);
  const evidence = [];
  for (const signal of SIGNALS) {
    for (const match of source.matchAll(signal.re)) {
      evidence.push(makeEvidence(source, match.index, 'staffing_signal', signal.confidence, 'quality_signal', 'This wording suggests the listing may be posted by a third-party recruiter or staffing firm.', { matchedText: match[0], value: signal.value }));
    }
  }
  return { detected: evidence.length > 0, confidence: evidence.length ? Math.max(...evidence.map((item) => item.confidence)) : 0, evidence };
}
