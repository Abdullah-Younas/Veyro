export const STORAGE_KEYS = Object.freeze({
  profile: 'veyroProfile',
  history: 'veyroHistory',
  companies: 'veyroCompanies',
  enabledSites: 'veyroEnabledSites',
  profileConfigured: 'veyroProfileConfigured',
  resumeProfile: 'veyroResumeProfile',
  scanPrefix: 'veyroScan:'
});

export const DEFAULT_PROFILE = Object.freeze({
  countryOfResidence: 'Pakistan',
  workAuthorizationCountries: ['PK'],
  timezone: 'Asia/Karachi',
  requiresVisaSponsorship: false,
  willingToRelocate: false,
  willingToWorkOnsite: true,
  willingToWorkHybrid: true,
  preferredEmploymentTypes: ['full_time', 'contract']
});

export const HISTORY_LIMIT = 100;

function asArray(value) { return Array.isArray(value) ? value : []; }
function clone(value) { return structuredClone(value); }

export function createStorageRepository(area) {
  if (!area || typeof area.get !== 'function' || typeof area.set !== 'function') {
    throw new TypeError('A chrome.storage.local-compatible storage area is required.');
  }

  async function getAll() { return area.get(null); }

  return {
    async initialize() {
      const data = await area.get([
        STORAGE_KEYS.profile, STORAGE_KEYS.history, STORAGE_KEYS.companies, STORAGE_KEYS.enabledSites, STORAGE_KEYS.profileConfigured, STORAGE_KEYS.resumeProfile
      ]);
      const profile = { ...clone(DEFAULT_PROFILE), ...(data[STORAGE_KEYS.profile] || {}) };
      profile.workAuthorizationCountries = asArray(profile.workAuthorizationCountries);
      profile.preferredEmploymentTypes = asArray(profile.preferredEmploymentTypes);
      const history = asArray(data[STORAGE_KEYS.history]).slice(0, HISTORY_LIMIT);
      const companies = [...new Set(asArray(data[STORAGE_KEYS.companies]).filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim()))];
      const enabledSites = [...new Set(asArray(data[STORAGE_KEYS.enabledSites]).filter((item) => typeof item === 'string'))];
      const profileConfigured = data[STORAGE_KEYS.profileConfigured] === true;
      const resumeProfile = data[STORAGE_KEYS.resumeProfile] || null;
      const defaults = {
        [STORAGE_KEYS.profile]: profile,
        [STORAGE_KEYS.history]: history,
        [STORAGE_KEYS.companies]: companies,
        [STORAGE_KEYS.enabledSites]: enabledSites,
        [STORAGE_KEYS.profileConfigured]: profileConfigured,
        [STORAGE_KEYS.resumeProfile]: resumeProfile
      };
      await area.set(defaults);
      return { profile, history, companies, enabledSites, profileConfigured, resumeProfile };
    },

    async getProfile() {
      const data = await area.get(STORAGE_KEYS.profile);
      return { ...clone(DEFAULT_PROFILE), ...(data[STORAGE_KEYS.profile] || {}) };
    },

    async saveProfile(profile) {
      const next = {
        ...clone(DEFAULT_PROFILE),
        ...(profile || {}),
        workAuthorizationCountries: asArray(profile?.workAuthorizationCountries),
        preferredEmploymentTypes: asArray(profile?.preferredEmploymentTypes)
      };
      await area.set({ [STORAGE_KEYS.profile]: next, [STORAGE_KEYS.profileConfigured]: true });
      return next;
    },

    async getResumeProfile() {
      const data = await area.get(STORAGE_KEYS.resumeProfile);
      return data[STORAGE_KEYS.resumeProfile] || null;
    },

    async saveResumeProfile(resumeProfile) {
      if (!resumeProfile || !Array.isArray(resumeProfile.skills)) throw new TypeError('A parsed resume profile is required.');
      await area.set({ [STORAGE_KEYS.resumeProfile]: clone(resumeProfile) });
      return clone(resumeProfile);
    },

    async clearResumeProfile() {
      await area.remove?.(STORAGE_KEYS.resumeProfile);
      return null;
    },

    async getHistory() {
      const data = await area.get(STORAGE_KEYS.history);
      return asArray(data[STORAGE_KEYS.history]).slice(0, HISTORY_LIMIT);
    },

    async addHistory(entry) {
      if (!entry || typeof entry !== 'object') throw new TypeError('A history entry is required.');
      const history = await this.getHistory();
      const existingIndex = entry.fingerprint
        ? history.findIndex((item) => item.fingerprint === entry.fingerprint)
        : -1;
      if (existingIndex >= 0) {
        const existing = history[existingIndex];
        const updated = {
          ...existing,
          lastSeen: entry.when || new Date().toISOString(),
          seenCount: (Number(existing.seenCount) || 1) + 1,
          status: entry.status || existing.status
        };
        const next = [...history];
        next[existingIndex] = updated;
        await area.set({ [STORAGE_KEYS.history]: next });
        return { added: false, history: next, entry: updated };
      }
      const next = [{ ...entry, seenCount: 1 }, ...history].slice(0, HISTORY_LIMIT);
      await area.set({ [STORAGE_KEYS.history]: next });
      return { added: true, history: next, entry: next[0] };
    },

    async clearHistory() {
      await area.set({ [STORAGE_KEYS.history]: [] });
      return [];
    },

    async getCompanies() {
      const data = await area.get(STORAGE_KEYS.companies);
      return asArray(data[STORAGE_KEYS.companies]);
    },

    async addCompany(name) {
      const clean = String(name || '').trim();
      if (!clean) return this.getCompanies();
      const companies = await this.getCompanies();
      const exists = companies.some((item) => item.toLocaleLowerCase() === clean.toLocaleLowerCase());
      const next = exists ? companies : [...companies, clean];
      await area.set({ [STORAGE_KEYS.companies]: next });
      return next;
    },

    async removeCompany(name) {
      const companies = await this.getCompanies();
      const next = companies.filter((item) => item !== name);
      await area.set({ [STORAGE_KEYS.companies]: next });
      return next;
    },

    async getEnabledSites() {
      const data = await area.get(STORAGE_KEYS.enabledSites);
      return asArray(data[STORAGE_KEYS.enabledSites]);
    },

    async setEnabledSites(sites) {
      const next = [...new Set(asArray(sites).filter((item) => typeof item === 'string'))];
      await area.set({ [STORAGE_KEYS.enabledSites]: next });
      return next;
    },

    async setScanSummary(origin, summary) {
      if (!origin) throw new TypeError('A website origin is required.');
      const key = `${STORAGE_KEYS.scanPrefix}${origin}`;
      await area.set({ [key]: summary });
      return summary;
    },

    async getScanSummary(origin) {
      if (!origin) return null;
      const key = `${STORAGE_KEYS.scanPrefix}${origin}`;
      const data = await area.get(key);
      return data[key] || null;
    },

    async exportData() {
      const data = await getAll();
      const scanSummaries = Object.fromEntries(
        Object.entries(data).filter(([key]) => key.startsWith(STORAGE_KEYS.scanPrefix))
      );
      return {
        application: 'Veyro',
        schemaVersion: 2,
        exportedAt: new Date().toISOString(),
        profile: data[STORAGE_KEYS.profile] || clone(DEFAULT_PROFILE),
        resumeProfile: data[STORAGE_KEYS.resumeProfile] || null,
        history: asArray(data[STORAGE_KEYS.history]),
        companies: asArray(data[STORAGE_KEYS.companies]),
        enabledSites: asArray(data[STORAGE_KEYS.enabledSites]),
        scanSummaries
      };
    },

    async clearPersonalData() {
      const data = await getAll();
      const scanKeys = Object.keys(data).filter((key) => key.startsWith(STORAGE_KEYS.scanPrefix));
      await area.remove?.([
        STORAGE_KEYS.history, STORAGE_KEYS.companies, ...scanKeys
      ]);
      await area.set({
        [STORAGE_KEYS.profile]: clone(DEFAULT_PROFILE),
        [STORAGE_KEYS.resumeProfile]: null,
        [STORAGE_KEYS.history]: [],
        [STORAGE_KEYS.companies]: [],
        [STORAGE_KEYS.profileConfigured]: false
      });
      return {
        profile: clone(DEFAULT_PROFILE),
        resumeProfile: null,
        history: [],
        companies: [],
        enabledSites: asArray(data[STORAGE_KEYS.enabledSites])
      };
    }
  };
}
