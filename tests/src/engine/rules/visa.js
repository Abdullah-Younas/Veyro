import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

const YES = /\b(visa sponsorship (?:is )?(?:available|provided|offered)|will sponsor (?:a )?visa|sponsorship available|we sponsor visas|eligible for visa sponsorship|immigration sponsorship provided)\b/gi;
const NO = /\b(no visa sponsorship|visa sponsorship (?:is )?unavailable|visa sponsorship (?:is )?not (?:available|provided|offered)|unable to sponsor|cannot sponsor|will not sponsor|we do not sponsor (?:visas|visa)|we don't sponsor (?:visas|visa)|do not sponsor (?:visas|visa)|must not require sponsorship|without sponsorship)\b/gi;
const CONDITIONAL = /\b(sponsorship may be available|visa sponsorship considered|case[- ]by[- ]case sponsorship|potential visa sponsorship|sponsorship subject to approval)\b/gi;

export function analyzeVisa(text) {
  const source = normalizeText(text);
  const evidence = [];
  const negatives = [...source.matchAll(NO)];
  const positives = [...source.matchAll(YES)].filter((match) => !/\b(no|not|never|without)\s+(?:visa\s+)?$/i.test(source.slice(Math.max(0, match.index - 18), match.index)));
  const conditional = [...source.matchAll(CONDITIONAL)];
  for (const match of negatives) evidence.push(makeEvidence(source, match.index, 'visa_sponsorship', 0.98, 'restricting', 'The employer explicitly says visa sponsorship is unavailable.', { matchedText: match[0], value: 'unavailable' }));
  for (const match of positives) evidence.push(makeEvidence(source, match.index, 'visa_sponsorship', 0.97, 'supporting', 'The employer explicitly indicates visa sponsorship is available.', { matchedText: match[0], value: 'available' }));
  for (const match of conditional) evidence.push(makeEvidence(source, match.index, 'visa_sponsorship', 0.76, 'uncertain', 'Sponsorship is described as conditional rather than guaranteed.', { matchedText: match[0], value: 'conditional' }));
  const value = negatives.length && !positives.length ? 'unavailable'
    : positives.length && !negatives.length ? 'available'
      : conditional.length || (positives.length && negatives.length) ? 'unclear' : 'not_stated';
  return { status: value, evidence };
}
