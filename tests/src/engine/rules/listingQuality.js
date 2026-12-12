import { normalizeText } from '../utils/text.js';
import { makeEvidence } from '../evidence.js';

export function analyzeListingAge(text, options = {}) {
  const source = normalizeText(text);
  const now = options.now ? new Date(options.now) : new Date();
  const evidence = [];
  let daysOld = null;
  let matched = null;
  const relative = source.match(/\b(posted|published|listed)\s+(\d{1,3})\s+(day|week|month)s?\s+ago\b/i);
  if (relative) {
    const amount = Number(relative[2]);
    daysOld = relative[3].toLowerCase().startsWith('week') ? amount * 7 : relative[3].toLowerCase().startsWith('month') ? amount * 30 : amount;
    matched = relative[0];
  } else {
    const absolute = source.match(/\b(?:posted|published|listed)\s+(?:on\s+)?(\d{4}-\d{2}-\d{2})\b/i);
    if (absolute) {
      const date = new Date(`${absolute[1]}T00:00:00Z`);
      if (!Number.isNaN(date.getTime())) {
        daysOld = Math.max(0, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - date.getTime()) / 86400000));
        matched = absolute[0];
      }
    }
  }
  if (matched) {
    const stale = daysOld >= (options.staleAfterDays ?? 30);
    const index = source.indexOf(matched);
    evidence.push(makeEvidence(source, index, 'listing_age', 0.96, stale ? 'warning' : 'informational', stale ? `The listing appears to be ${daysOld} days old, so availability should be verified.` : `The listing appears to be ${daysOld} days old.`, { matchedText: matched, daysOld }));
  }
  return { daysOld, status: daysOld === null ? 'unknown' : daysOld >= (options.staleAfterDays ?? 30) ? 'possibly_stale' : 'recent', evidence };
}

export function createListingFingerprint({ title = '', company = '', location = '', description = '' } = {}) {
  const normalize = (value) => normalizeText(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const core = [normalize(title), normalize(company), normalize(location), normalize(description).slice(0, 1200)].join('|');
  let hash = 2166136261;
  for (let i = 0; i < core.length; i += 1) {
    hash ^= core.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `veyro-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function detectDuplicate(fingerprint, knownFingerprints = []) {
  const exists = knownFingerprints.some((item) => (typeof item === 'string' ? item : item?.fingerprint) === fingerprint);
  return { isDuplicate: exists, fingerprint, confidence: exists ? 1 : 0 };
}
