import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';
import { findCountryMentions } from '../countries.js';

const REQUIRED = /\b(must (?:already )?have (?:the )?(?:right|authorization|authorisation) to work|must be legally authorized to work|must be eligible to work in|eligible to work in|must have existing work authorization|existing work authorization required|authorized to work in|authorised to work in|valid work permit required|right to work required|no sponsorship will be provided)\b/gi;
const NOT_REQUIRED = /\b(no work authorization required|work authorization is not required|we can employ candidates without existing authorization|sponsorship available for qualified candidates)\b/gi;

export function analyzeAuthorization(text) {
  const source = normalizeText(text);
  const required = [...source.matchAll(REQUIRED)];
  const notRequired = [...source.matchAll(NOT_REQUIRED)];
  const evidence = [];
  const requiredCountries = [];
  for (const mention of findCountryMentions(source)) {
    const start = Math.max(source.lastIndexOf('.', mention.index), source.lastIndexOf(';', mention.index), source.lastIndexOf('\n', mention.index)) + 1;
    const endCandidates = [source.indexOf('.', mention.index), source.indexOf(';', mention.index), source.indexOf('\n', mention.index)].filter((i) => i >= 0);
    const end = endCandidates.length ? Math.min(...endCandidates) : source.length;
    const sentence = source.slice(start, end);
    if (REQUIRED.test(sentence)) requiredCountries.push({ code: mention.code, name: mention.name, matchedText: mention.alias, evidence: sentence.trim() });
    REQUIRED.lastIndex = 0;
  }
  for (const match of required) evidence.push(makeEvidence(source, match.index, 'work_authorization', 0.97, 'restricting', 'The listing requires existing permission to work and may exclude candidates who need sponsorship.', { matchedText: match[0], value: 'existing_authorization_required' }));
  for (const match of notRequired) evidence.push(makeEvidence(source, match.index, 'work_authorization', 0.86, 'supporting', 'The listing says existing work authorization is not required or indicates sponsorship may be possible.', { matchedText: match[0], value: 'not_required' }));
  return {
    requiredCountries: [...new Map(requiredCountries.map((item) => [item.code, item])).values()],
    status: required.length && !notRequired.length ? 'required' : notRequired.length && !required.length ? 'not_required' : required.length || notRequired.length ? 'conflicting' : 'not_stated',
    evidence
  };
}
