import { normalizeText } from '../utils/text.js';
import { findCountryMentions, findRegionMentions } from '../countries.js';
import { makeEvidence } from '../evidence.js';

const SCOPE_CUE = /\b(only|within|must be based|based in|located in|residing in|residents of|residents|candidates in|applicants in|hiring in|eligible in|open to candidates in|work from|remote in|remote within)\b/i;
const CONTEXT_EXCLUSION = /\b(not limited to|including|for example|such as|clients in|customers in|serving|supporting|travel to|timezone overlap with)\b/i;
const WORLDWIDE = /\b(work from anywhere in the world|anywhere in the world|open to (?:applicants|candidates) worldwide|worldwide candidates|remote worldwide|globally remote|open globally|anywhere globally)\b/gi;

export function analyzeGeography(text) {
  const source = normalizeText(text);
  const mentions = [...findCountryMentions(source), ...findRegionMentions(source)].sort((a, b) => a.index - b.index);
  const restrictions = [];
  const evidence = [];
  const worldwideMatches = [...source.matchAll(WORLDWIDE)].filter((match) => !/\b(no|not|never|isn't)\s+(?:fully\s+)?$/i.test(source.slice(Math.max(0, match.index - 16), match.index)));
  for (const match of worldwideMatches) evidence.push(makeEvidence(source, match.index, 'geographic_eligibility', 0.96, 'supporting', 'The listing explicitly states that applicants may work from anywhere worldwide.', { matchedText: match[0], value: 'worldwide' }));
  for (const mention of mentions) {
    const start = Math.max(source.lastIndexOf('.', mention.index), source.lastIndexOf(';', mention.index), source.lastIndexOf('\n', mention.index)) + 1;
    const ends = [source.indexOf('.', mention.index), source.indexOf(';', mention.index), source.indexOf('\n', mention.index)].filter((i) => i >= 0);
    const end = ends.length ? Math.min(...ends) : source.length;
    const sentence = source.slice(start, end).trim();
    const beforeMention = source.slice(start, mention.index);
    const remoteScope = /\bremote(?:\s+role)?\s*[-:(]?\s*$/i.test(beforeMention);
    const ambiguousHybridWorkplace = /\bhybrid\b/i.test(sentence) && /\bbased in\b/i.test(sentence) && !/\b(candidates|applicants|residents)\b/i.test(sentence);
    if (ambiguousHybridWorkplace || (!SCOPE_CUE.test(sentence) && !remoteScope) || CONTEXT_EXCLUSION.test(sentence)) continue;
    const item = { type: mention.type, code: mention.code, id: mention.id, name: mention.name, evidence: sentence, confidence: 0.88 };
    restrictions.push(item);
    evidence.push(makeEvidence(source, mention.index, 'geographic_eligibility', 0.88, 'restricting', 'The location is linked to where applicants must live, be based or be eligible to work.', { matchedText: mention.alias, value: mention.name, locationType: mention.type }));
  }
  const scope = restrictions.some((item) => item.type === 'region') ? 'regional' : restrictions.length ? 'country_specific' : worldwideMatches.length ? 'worldwide' : 'unspecified';
  return { scope, restrictions, mentions: mentions.map(({ index, ...item }) => item), evidence };
}
