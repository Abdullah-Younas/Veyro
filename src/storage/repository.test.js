import { describe, expect, it } from 'vitest';
import { createStorageRepository, DEFAULT_PROFILE, HISTORY_LIMIT, STORAGE_KEYS } from './repository.js';

function createMemoryArea(seed = {}) {
  const data = structuredClone(seed);
  return {
    data,
    async get(keys) {
      if (keys === null) return structuredClone(data);
      if (typeof keys === 'string') return Object.hasOwn(data, keys) ? { [keys]: structuredClone(data[keys]) } : {};
      const result = {};
      for (const key of keys || []) if (Object.hasOwn(data, key)) result[key] = structuredClone(data[key]);
      return result;
    },
    async set(values) { Object.assign(data, structuredClone(values)); },
    async remove(keys) { for (const key of Array.isArray(keys) ? keys : [keys]) delete data[key]; }
  };
}

const entry = (fingerprint, title = 'Engineer') => ({
  id: fingerprint, fingerprint, title, company: 'Example Co', status: 'uncertain', when: '2026-12-12T00:00:00.000Z'
});

describe('Veyro local storage repository', () => {
  it('initializes missing data with a default candidate profile', async () => {
    const area = createMemoryArea();
    const store = createStorageRepository(area);
    const state = await store.initialize();
    expect(state.profile).toEqual(DEFAULT_PROFILE);
    expect(state.history).toEqual([]);
    expect(area.data[STORAGE_KEYS.profile]).toEqual(DEFAULT_PROFILE);
  });

  it('persists candidate profile fields without merging residence and authorization', async () => {
    const area = createMemoryArea();
    const store = createStorageRepository(area);
    const saved = await store.saveProfile({ countryOfResidence: 'Pakistan', workAuthorizationCountries: ['PK', 'GB'] });
    expect(saved.countryOfResidence).toBe('Pakistan');
    expect(saved.workAuthorizationCountries).toEqual(['PK', 'GB']);
    expect(saved.timezone).toBe('Asia/Karachi');
    expect((await store.getProfile()).workAuthorizationCountries).toEqual(['PK', 'GB']);
  });

  it('deduplicates history by fingerprint and records repeat sightings', async () => {
    const store = createStorageRepository(createMemoryArea());
    expect((await store.addHistory(entry('abc'))).added).toBe(true);
    const repeated = await store.addHistory({ ...entry('abc'), when: '2026-12-13T00:00:00.000Z' });
    expect(repeated.added).toBe(false);
    expect(repeated.history).toHaveLength(1);
    expect(repeated.entry.seenCount).toBe(2);
    expect(repeated.entry.lastSeen).toBe('2026-12-13T00:00:00.000Z');
  });

  it('keeps history within the configured limit', async () => {
    const store = createStorageRepository(createMemoryArea());
    for (let index = 0; index < HISTORY_LIMIT + 5; index += 1) await store.addHistory(entry(`fp-${index}`));
    const history = await store.getHistory();
    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0].fingerprint).toBe(`fp-${HISTORY_LIMIT + 4}`);
  });

  it('adds companies case-insensitively and removes exact saved entries', async () => {
    const store = createStorageRepository(createMemoryArea());
    await store.addCompany('Example Inc');
    const companies = await store.addCompany(' example inc ');
    expect(companies).toEqual(['Example Inc']);
    expect(await store.removeCompany('Example Inc')).toEqual([]);
  });

  it('persists enabled websites without duplicates', async () => {
    const store = createStorageRepository(createMemoryArea());
    expect(await store.setEnabledSites(['https://jobs.example', 'https://jobs.example'])).toEqual(['https://jobs.example']);
    expect(await store.getEnabledSites()).toEqual(['https://jobs.example']);
  });

  it('stores and retrieves per-origin scan summaries', async () => {
    const store = createStorageRepository(createMemoryArea());
    const summary = { scanned: 8, eligible: 2, restricted: 3, uncertain: 3 };
    await store.setScanSummary('https://jobs.example', summary);
    expect(await store.getScanSummary('https://jobs.example')).toEqual(summary);
  });

  it('exports user data and scan summaries without unrelated storage keys', async () => {
    const area = createMemoryArea({ unrelatedKey: 'do not export', 'veyroScan:https://jobs.example': { scanned: 1 } });
    const store = createStorageRepository(area);
    await store.initialize();
    const backup = await store.exportData();
    expect(backup.application).toBe('Veyro');
    expect(backup.schemaVersion).toBe(2);
    expect(backup.scanSummaries['veyroScan:https://jobs.example']).toEqual({ scanned: 1 });
    expect(backup.unrelatedKey).toBeUndefined();
  });

  it('clears profile, history, blacklist and summaries while preserving enabled sites', async () => {
    const area = createMemoryArea({
      [STORAGE_KEYS.profile]: { ...DEFAULT_PROFILE, countryOfResidence: 'Canada' },
      [STORAGE_KEYS.history]: [entry('abc')],
      [STORAGE_KEYS.companies]: ['Blocked Co'],
      [STORAGE_KEYS.enabledSites]: ['https://jobs.example'],
      'veyroScan:https://jobs.example': { scanned: 1 }
    });
    const store = createStorageRepository(area);
    const state = await store.clearPersonalData();
    expect(state.profile).toEqual(DEFAULT_PROFILE);
    expect(state.history).toEqual([]);
    expect(state.companies).toEqual([]);
    expect(state.enabledSites).toEqual(['https://jobs.example']);
    expect(area.data['veyroScan:https://jobs.example']).toBeUndefined();
  });

  it('requires one-time profile setup and marks the profile configured after saving', async () => {
    const area = createMemoryArea();
    const store = createStorageRepository(area);
    const initial = await store.initialize();
    expect(initial.profileConfigured).toBe(false);
    await store.saveProfile({ ...DEFAULT_PROFILE, countryOfResidence: 'Pakistan' });
    const next = await store.initialize();
    expect(next.profileConfigured).toBe(true);
  });

});

describe('local resume profile storage', () => {
  it('stores, retrieves, exports and clears the parsed resume profile', async () => {
    const area = createMemoryArea();
    const store = createStorageRepository(area);
    const resumeProfile = { fileName: 'resume.pdf', skills: [{ name: 'C++' }], projects: [{ description: 'Built an engine.' }] };
    await store.initialize();
    await store.saveResumeProfile(resumeProfile);
    expect(await store.getResumeProfile()).toEqual(resumeProfile);
    expect((await store.exportData()).resumeProfile).toEqual(resumeProfile);
    const cleared = await store.clearPersonalData();
    expect(cleared.resumeProfile).toBeNull();
    expect(await store.getResumeProfile()).toBeNull();
  });
});
