import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';
import { findCountryMentions, findRegionMentions } from '../countries.js';

const RELOCATION = /\b(relocation (?:is )?(?:required|necessary)|must relocate|willingness to relocate|relocation assistance (?:is )?available|we require relocation)\b/gi;
const DAY_COUNT = '(?:\\d+|one|two|three|four|five|six|seven)';
const OFFICE_ATTENDANCE = new RegExp(`\\b(${DAY_COUNT}\\s+days?\\s+(?:per|a)\\s+week\\s+(?:in|at)\\s+(?:the )?office|(?:work from|attend|in) (?:that |the )?office\\s+${DAY_COUNT}\\s+days?\\s+(?:per|a)\\s+week|in (?:the )?office\\s+${DAY_COUNT}\\s+days?|office attendance required|must attend the office)\\b`, 'gi');

export function analyzeWorkplace(text) {
  const source = normalizeText(text);
  const relocation = [...source.matchAll(RELOCATION)];
  const attendance = [...source.matchAll(OFFICE_ATTENDANCE)];
  const evidence = [];
  const mentions = [...findCountryMentions(source), ...findRegionMentions(source)];
  const locations = mentions.filter((mention) => {
    const start = Math.max(source.lastIndexOf('.', mention.index), source.lastIndexOf(';', mention.index), source.lastIndexOf('\n', mention.index)) + 1;
    const before = source.slice(start, mention.index);
    return /\b(?:office|headquarters|workplace|on[- ]?site|onsite|hybrid)\b.*\b(?:in|based in|located in)\s*$/i.test(before);
  });
  for (const location of locations) {
    const index = location.index;
    evidence.push(makeEvidence(source, index, 'workplace_location', 0.88, 'informational', `The listing identifies ${location.name} as a workplace location; this does not by itself establish where applicants must reside.`, { matchedText: location.alias, value: location.name }));
  }
  for (const match of relocation) evidence.push(makeEvidence(source, match.index, 'relocation', 0.92, /assistance.*available/i.test(match[0]) ? 'supporting' : 'restricting', /assistance.*available/i.test(match[0]) ? 'The listing mentions relocation assistance.' : 'The listing indicates relocation may be required.', { matchedText: match[0], value: /assistance.*available/i.test(match[0]) ? 'assistance_available' : 'required' }));
  for (const match of attendance) evidence.push(makeEvidence(source, match.index, 'office_attendance', 0.94, 'restricting', 'The listing specifies an office attendance requirement.', { matchedText: match[0], value: match[0] }));
  return { relocation: relocation.length ? (relocation.some((m) => /assistance.*available/i.test(m[0])) ? 'assistance_available' : 'required') : 'not_stated', officeAttendance: attendance.map((m) => m[0]), locations, evidence };
}
