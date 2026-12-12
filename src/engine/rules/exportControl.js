import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

const EXPORT_CONTROL = /\b(export[- ]controlled|export control(?:led)?|ITAR|EAR|Bureau of Industry and Security|Directorate of Defense Trade Controls|without additional export licensing|export licensing)\b/gi;
const EXPLICIT_PERSON_LIMIT = /\b(?:U\.?S\.? persons? only|must be a U\.?S\.? person|U\.?S\.? citizens? only|citizenship requirement|must be eligible to access export[- ]controlled information as a U\.?S\.? person)\b/gi;

export function analyzeExportControl(text) {
  const source = normalizeText(text);
  const matches = [...source.matchAll(EXPORT_CONTROL)];
  const explicitLimits = [...source.matchAll(EXPLICIT_PERSON_LIMIT)];
  const evidence = [];
  for (const match of matches) {
    evidence.push(makeEvidence(source, match.index, 'export_control', 0.94, explicitLimits.length ? 'restricting' : 'uncertain', explicitLimits.length
      ? 'The listing explicitly limits access to a defined U.S. person or citizenship category.'
      : 'The listing mentions export-controlled information. This may require additional eligibility or licensing checks, but the phrase alone does not establish the candidate’s legal status.',
    { matchedText: match[0], value: explicitLimits.length ? 'explicit_person_restriction' : 'license_or_access_review' }));
  }
  for (const match of explicitLimits) {
    evidence.push(makeEvidence(source, match.index, 'export_control', 0.98, 'restricting', 'The listing explicitly limits eligibility by U.S. person or citizenship status.', { matchedText: match[0], value: 'explicit_person_restriction' }));
  }
  return { status: explicitLimits.length ? 'restricted' : matches.length ? 'review_required' : 'not_stated', evidence };
}
