import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

const MANDATORY = /\b(must overlap|mandatory overlap|working hours are|core hours are|required timezone|time zone requirement|within \d{1,2} hours? of|(?:must|required|mandatory).{0,30}\b(?:UTC|GMT)\s*[+-]\s*\d{1,2}\b|\b(?:UTC|GMT)\s*[+-]\s*\d{1,2}\s+timezone\s+(?:is\s+)?required)\b/gi;
const PREFERRED = /\b(preferred timezone|preferred time zone|timezone preferred|time zone preferred|ideally located in|timezone overlap preferred|time zone overlap preferred|\b(?:UTC|GMT)\s*[+-]\s*\d{1,2}\s+(?:timezone\s+)?preferred|nice to have.*(?:UTC|GMT)|overlap is preferred)\b/gi;
const FLEXIBLE = /\b(any timezone|any time zone|timezone independent|time zone independent|flexible working hours|work asynchronously)\b/gi;

export function analyzeTimezone(text) {
  const source = normalizeText(text);
  const mandatory = [...source.matchAll(MANDATORY)];
  const preferred = [...source.matchAll(PREFERRED)];
  const flexible = [...source.matchAll(FLEXIBLE)];
  const evidence = [];
  for (const match of mandatory) evidence.push(makeEvidence(source, match.index, 'timezone', 0.9, 'restricting', 'The listing states a mandatory timezone, location or working-hours overlap.', { matchedText: match[0], value: 'mandatory' }));
  for (const match of preferred) evidence.push(makeEvidence(source, match.index, 'timezone', 0.86, 'supporting', 'The listing describes timezone alignment as preferred, not mandatory.', { matchedText: match[0], value: 'preferred' }));
  for (const match of flexible) evidence.push(makeEvidence(source, match.index, 'timezone', 0.9, 'supporting', 'The listing explicitly describes timezone or working-hour flexibility.', { matchedText: match[0], value: 'flexible' }));
  const status = mandatory.length && !flexible.length ? 'mandatory' : preferred.length && !mandatory.length ? 'preferred' : flexible.length && !mandatory.length ? 'flexible' : mandatory.length && flexible.length ? 'conflicting' : 'not_stated';
  return { status, evidence };
}

export function evaluateTimezoneCompatibility(requirement, candidateTimezone, referenceDate = new Date()) {
  if (!candidateTimezone) return { status: 'unknown', candidateTimezone: null, requiredOffsetsMinutes: [], candidateOffsetMinutes: null, nearestDifferenceMinutes: null };
  const offsets = [...requirement.evidence.map((item) => item.text).join(' ').matchAll(/\b(?:UTC|GMT)\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?\b/gi)]
    .map((match) => (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] ?? 0)));
  if (!offsets.length) return { status: 'unknown', candidateTimezone, requiredOffsetsMinutes: [], candidateOffsetMinutes: null, nearestDifferenceMinutes: null };
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: candidateTimezone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(referenceDate);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const localAsUtc = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day), Number(values.hour), Number(values.minute), Number(values.second));
    const candidateOffsetMinutes = Math.round((localAsUtc - referenceDate.getTime()) / 60000);
    const nearestDifferenceMinutes = Math.min(...offsets.map((offset) => Math.abs(offset - candidateOffsetMinutes)));
    return { status: 'offset_comparable', candidateTimezone, requiredOffsetsMinutes: offsets, candidateOffsetMinutes, nearestDifferenceMinutes };
  } catch {
    return { status: 'unknown', candidateTimezone, requiredOffsetsMinutes: offsets, candidateOffsetMinutes: null, nearestDifferenceMinutes: null };
  }
}
