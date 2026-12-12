import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

const RULES = [
  { type: 'fully_remote', re: /\b(fully remote|100% remote|remote[- ]first|work from anywhere|anywhere in the world|worldwide remote|global remote|remote worldwide)\b/gi, label: 'Fully remote' },
  { type: 'remote', re: /\b(remote position|remote role|remote work|work remotely|remote opportunity|remote job|remote)\b/gi, label: 'Remote' },
  { type: 'hybrid', re: /\b(hybrid|part[- ]time in office|days? (?:per week )?in the office|office attendance)\b/gi, label: 'Hybrid' },
  { type: 'onsite', re: /\b(on[- ]site|onsite|in[- ]office|office[- ]based|work from our office)\b/gi, label: 'On-site' }
];
const ENGAGEMENT_RULES = [
  { type: 'contract', re: /\b(contract(?:or|ual)?|fixed[- ]term contract|12[- ]month contract)\b/gi },
  { type: 'freelance', re: /\b(freelance|freelancer|independent contractor|gig work)\b/gi },
  { type: 'internship', re: /\b(internship|intern role|intern position|summer intern)\b/gi },
  { type: 'permanent', re: /\b(full[- ]time permanent|permanent position|permanent role)\b/gi },
  { type: 'part_time', re: /\b(part[- ]time)\b/gi },
  { type: 'full_time', re: /\b(full[- ]time)\b/gi },
  { type: 'temporary', re: /\b(temporary|temp role|seasonal role)\b/gi }
];

function hasNegation(text, index) {
  const before = text.slice(Math.max(0, index - 35), index);
  return /\b(no|not|isn't|is not|never|without)\s+(?:(?:a|an|the)\s+)?(?:fully\s+)?$/i.test(before);
}

export function classifyEmployment(text) {
  const source = normalizeText(text);
  const arrangements = [];
  const engagementTypes = [];
  const evidence = [];

  for (const rule of RULES) {
    for (const match of source.matchAll(rule.re)) {
      if (hasNegation(source, match.index)) continue;
      arrangements.push(rule.type);
      evidence.push(makeEvidence(source, match.index, 'employment_arrangement', 0.96, 'supporting', `The listing explicitly describes the role as ${rule.label.toLowerCase()}.`, { matchedText: match[0], value: rule.type }));
    }
  }
  for (const rule of ENGAGEMENT_RULES) {
    for (const match of source.matchAll(rule.re)) {
      engagementTypes.push(rule.type);
      evidence.push(makeEvidence(source, match.index, 'engagement_type', 0.94, 'supporting', `The listing mentions ${rule.type.replace('_', ' ')} employment.`, { matchedText: match[0], value: rule.type }));
    }
  }


  const uniqueArrangements = [...new Set(arrangements)];
  const arrangement = uniqueArrangements.includes('hybrid') ? 'hybrid'
    : uniqueArrangements.includes('onsite') ? 'onsite'
      : uniqueArrangements.includes('fully_remote') ? 'fully_remote'
        : uniqueArrangements.includes('remote') ? 'remote' : 'unknown';

  return {
    arrangement,
    arrangements: uniqueArrangements,
    engagementTypes: [...new Set(engagementTypes)],
    evidence
  };
}
