import React, { useEffect, useMemo, useState } from 'react';
import { COUNTRIES } from '../engine/countries.js';
import { createStorageRepository, DEFAULT_PROFILE, STORAGE_KEYS } from '../storage/repository.js';
import '../styles/index.css';

const EMPTY_PROFILE = DEFAULT_PROFILE;
const { profile: PROFILE_KEY, history: HISTORY_KEY, companies: COMPANIES_KEY, enabledSites: ENABLED_SITES_KEY } = STORAGE_KEYS;
const TIMEZONES = ['Asia/Karachi','Asia/Kolkata','Asia/Dubai','Europe/London','Europe/Berlin','Europe/Paris','America/New_York','America/Chicago','America/Los_Angeles','America/Toronto','Australia/Sydney','Asia/Singapore','Asia/Tokyo','UTC'];

function cx(...parts) { return parts.filter(Boolean).join(' '); }
function pretty(value = '') { return String(value).replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function StatusPill({ status }) { const labels = { eligible: 'Eligible', restricted: 'Restricted', uncertain: 'Uncertain' }; return <span className={`status-pill status-${status || 'uncertain'}`}><i />{labels[status] || 'Uncertain'}</span>; }
function Field({ label, hint, children }) { return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>; }
function Toggle({ checked, onChange, label, description }) { return <label className="toggle-row"><span className="toggle-copy"><strong>{label}</strong>{description && <small>{description}</small>}</span><input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} /><span className="toggle-track" /></label>; }
function SectionTitle({ eyebrow, title, detail, action }) { return <div className="section-title"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{detail && <p className="muted section-detail">{detail}</p>}</div>{action}</div>; }

function Dashboard({ tab, enabled, summary, loading, error, onToggle, onScan, profile, onProfile }) {
  const host = tab?.url ? (() => { try { return new URL(tab.url).hostname; } catch { return ''; } })() : '';
  const canEnable = Boolean(tab?.url && /^https?:/.test(tab.url));
  const counts = summary || { scanned: 0, eligible: 0, restricted: 0, uncertain: 0 };
  return <div className="screen-stack">
    <div className="welcome-block"><div className="welcome-top"><span className="eyebrow">AUTOMATIC JOB INTELLIGENCE</span><span className="privacy-chip"><span /> ON-DEVICE</span></div><h1>Know before<br/>you <em>apply.</em></h1><p>Veyro screens job listings as you browse and marks conflicts against your candidate profile.</p></div>
    <section className="panel scan-panel">
      <div className="panel-heading"><div><p className="eyebrow">CURRENT WEBSITE</p><h3>{host || 'No supported page selected'}</h3></div><span className={`scan-state ${enabled ? 'scan-on' : ''}`}><i />{enabled ? 'AUTO SCAN ON' : 'NOT ACTIVE'}</span></div>
      <p className="scan-description">{enabled ? 'Veyro is watching this site for job listings. New listings are checked automatically as the page changes.' : canEnable ? 'Enable Veyro on this website. It will inspect visible job cards locally and keep scanning as new results load.' : 'Open a normal website tab to enable automatic scanning.'}</p>
      <button className="button-primary button-full" onClick={onToggle} disabled={loading || !canEnable}>{loading ? 'Applying…' : enabled ? 'Disable on this website' : 'Enable automatic scanning'}</button>
      {enabled && <button className="button-secondary button-full scan-again" onClick={onScan}>Scan this page again ↻</button>}
      {error && <p className="form-error">{error}</p>}
      <p className="field-hint">Site access is requested only when you enable it. Use Veyro only on websites whose terms permit browser-extension analysis. No LinkedIn or Indeed-specific integration is included.</p>
    </section>
    <div className="profile-strip"><div className="profile-avatar">{COUNTRIES.find((country) => country.name === profile.countryOfResidence)?.code || '—'}</div><div className="profile-strip-copy"><strong>{profile.countryOfResidence || 'Country not set'}</strong><span>{profile.timezone || 'Timezone not set'} · {profile.requiresVisaSponsorship ? 'Sponsorship needed' : 'No sponsorship requirement'}</span></div><button className="text-button" onClick={onProfile}>Edit profile</button></div>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">LIVE PAGE SCAN</p><h3>{counts.scanned ? `${counts.scanned} listings detected` : 'Waiting for listings'}</h3></div><span className="subtle-count">{summary?.updatedAt ? new Date(summary.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'NO SCAN YET'}</span></div>
      <div className="scan-metrics"><div><strong>{counts.eligible || 0}</strong><span>Eligible</span></div><div><strong>{counts.restricted || 0}</strong><span>Restricted</span></div><div><strong>{counts.uncertain || 0}</strong><span>Uncertain</span></div></div>
      <div className="scan-legend"><span className="legend-green">Green · no direct conflict</span><span className="legend-red">Red · profile conflict</span><span className="legend-amber">Amber · needs evidence</span></div>
    </section>
    <div className="trust-row"><span>◇</span><p>Job-page text is analyzed on this device. Veyro does not send descriptions or browsing activity to external servers.</p></div>
  </div>;
}

function HistoryScreen({ history, onClear }) {
  return <div className="screen-stack"><SectionTitle eyebrow="YOUR ACTIVITY" title="Scanned listings" detail="Listings Veyro has detected on enabled websites." action={history.length > 0 && <button className="text-button" onClick={onClear}>Clear</button>} />
    {history.length === 0 ? <div className="empty-state"><div className="empty-symbol">↺</div><h3>No scanned jobs yet</h3><p>Enable automatic scanning on a job website. Detected listings will appear here.</p></div> : <div className="history-list">{history.map((item) => <div className="history-item" key={item.id}><div className="history-mark">{(item.company || item.title || 'J').slice(0, 1).toUpperCase()}</div><div className="history-copy"><strong>{item.title || 'Job listing'}</strong><span>{item.company || 'Company unknown'} · {item.location || (() => { try { return new URL(item.url).hostname; } catch { return 'Website unknown'; } })()}</span><span>{new Date(item.when).toLocaleString()}</span></div><StatusPill status={item.status} /></div>)}</div>}
  </div>;
}

function CompaniesScreen({ companies, onAdd, onRemove }) {
  const [name, setName] = useState('');
  function submit(event) { event.preventDefault(); if (name.trim()) { onAdd(name.trim()); setName(''); } }
  return <div className="screen-stack"><SectionTitle eyebrow="PERSONAL FILTERS" title="Company blacklist" detail="Listings from these employers are marked restricted." />
    <form className="panel blacklist-form" onSubmit={submit}><Field label="Company name"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter a company name" /></Field><button className="button-primary button-full" type="submit" disabled={!name.trim()}>Add to blacklist <span>＋</span></button></form>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">BLOCKLIST</p><h3>{companies.length} compan{companies.length === 1 ? 'y' : 'ies'}</h3></div></div>{companies.length === 0 ? <p className="empty-copy">No companies added.</p> : <div className="company-list">{companies.map((company) => <div className="company-row" key={company}><div className="company-monogram">{company.slice(0, 1).toUpperCase()}</div><strong>{company}</strong><button className="icon-button" onClick={() => onRemove(company)} aria-label={`Remove ${company}`}>×</button></div>)}</div>}</section>
  </div>;
}

function ProfileScreen({ profile, onSave, onExport, onClearData }) {
  const [draft, setDraft] = useState(profile);
  const [countryQuery, setCountryQuery] = useState('');
  useEffect(() => setDraft(profile), [profile]);
  const countries = useMemo(() => COUNTRIES.filter((country) => country.name.toLowerCase().includes(countryQuery.toLowerCase()) || country.code.toLowerCase().includes(countryQuery.toLowerCase())), [countryQuery]);
  function update(key, value) { setDraft((current) => ({ ...current, [key]: value })); }
  function toggleAuthorization(code) { update('workAuthorizationCountries', draft.workAuthorizationCountries.includes(code) ? draft.workAuthorizationCountries.filter((item) => item !== code) : [...draft.workAuthorizationCountries, code]); }
  function toggleEmployment(type) { update('preferredEmploymentTypes', draft.preferredEmploymentTypes.includes(type) ? draft.preferredEmploymentTypes.filter((item) => item !== type) : [...draft.preferredEmploymentTypes, type]); }
  return <div className="screen-stack"><SectionTitle eyebrow="CANDIDATE SETTINGS" title="Your profile" detail="Automatic eligibility checks use these preferences." />
    <section className="panel profile-form"><div className="panel-heading"><div><p className="eyebrow">01 / LOCATION</p><h3>Where you are based</h3></div></div>
      <Field label="Country of residence"><select value={draft.countryOfResidence} onChange={(event) => update('countryOfResidence', event.target.value)}>{COUNTRIES.map((country) => <option key={country.code} value={country.name}>{country.name}</option>)}</select></Field>
      <Field label="Timezone"><select value={draft.timezone} onChange={(event) => update('timezone', event.target.value)}>{TIMEZONES.map((timezone) => <option key={timezone} value={timezone}>{timezone.replaceAll('_', ' ')}</option>)}</select></Field>
      <div className="field"><span className="field-label">Countries where you have work authorization</span><input className="country-search" value={countryQuery} onChange={(event) => setCountryQuery(event.target.value)} placeholder="Search countries…" /><div className="authorization-picker">{countries.slice(0, 24).map((country) => <label className="check-chip" key={country.code}><input type="checkbox" checked={draft.workAuthorizationCountries.includes(country.code)} onChange={() => toggleAuthorization(country.code)} /><span>{country.name}</span></label>)}</div><span className="field-hint">Residence and work authorization are separate. Select only countries where you already have the right to work.</span></div>
    </section>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">02 / MOBILITY</p><h3>Work preferences</h3></div></div>
      <Toggle label="Willing to relocate" description="Consider jobs requiring a move." checked={draft.willingToRelocate} onChange={(value) => update('willingToRelocate', value)} />
      <Toggle label="Open to on-site roles" checked={draft.willingToWorkOnsite} onChange={(value) => update('willingToWorkOnsite', value)} />
      <Toggle label="Open to hybrid roles" checked={draft.willingToWorkHybrid} onChange={(value) => update('willingToWorkHybrid', value)} />
      <Toggle label="I require visa sponsorship" description="Flag listings that explicitly cannot sponsor." checked={draft.requiresVisaSponsorship} onChange={(value) => update('requiresVisaSponsorship', value)} />
    </section>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">03 / EMPLOYMENT</p><h3>Preferred job types</h3></div></div><div className="employment-chips">{['full_time','part_time','contract','freelance','internship','temporary','permanent'].map((type) => <label className="check-chip" key={type}><input type="checkbox" checked={draft.preferredEmploymentTypes.includes(type)} onChange={() => toggleEmployment(type)} /><span>{pretty(type)}</span></label>)}</div><p className="field-hint">Preferences do not automatically disqualify a listing.</p></section>
    <section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">04 / YOUR DATA</p><h3>Local data & privacy</h3></div></div><p className="field-hint data-description">Your profile, scan history, blacklist and scan summaries stay in Chrome storage on this device. Nothing is uploaded to a Veyro server.</p><div className="data-actions"><button className="button-secondary" type="button" onClick={onExport}>Export my data ↓</button><button className="button-danger-outline" type="button" onClick={onClearData}>Clear personal data</button></div><p className="field-hint">Clearing personal data resets your profile and removes history, blacklist entries and scan summaries. Website scanning permissions remain enabled until you disable them separately.</p></section>
    <div className="sticky-save"><span>Saved locally on this device.</span><button className="button-primary" onClick={() => onSave(draft)}>Save profile <span>✓</span></button></div>
  </div>;
}

export default function App({ optionsPage = false }) {
  const [screen, setScreen] = useState(optionsPage ? 'profile' : 'dashboard');
  const storage = useMemo(() => globalThis.chrome?.storage?.local ? createStorageRepository(globalThis.chrome.storage.local) : null, []);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [history, setHistory] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [enabledSites, setEnabledSites] = useState([]);
  const [tab, setTab] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const origin = useMemo(() => { try { return tab?.url ? new URL(tab.url).origin : ''; } catch { return ''; } }, [tab?.url]);
  const enabled = Boolean(origin && enabledSites.includes(origin));

  useEffect(() => {
    if (!storage) return;
    storage.initialize().then((state) => {
      setProfile(state.profile);
      setHistory(state.history);
      setCompanies(state.companies);
      setEnabledSites(state.enabledSites);
    }).catch((failure) => setError(failure?.message || 'Could not load local Veyro data.'));
    chrome.tabs?.query({ active: true, lastFocusedWindow: true }).then(([active]) => setTab(active || null)).catch(() => {});
    const listener = (changes, area) => {
      if (area !== 'local') return;
      if (changes[PROFILE_KEY]) setProfile(changes[PROFILE_KEY].newValue || EMPTY_PROFILE);
      if (changes[HISTORY_KEY]) setHistory(changes[HISTORY_KEY].newValue || []);
      if (changes[COMPANIES_KEY]) setCompanies(changes[COMPANIES_KEY].newValue || []);
      if (changes[ENABLED_SITES_KEY]) setEnabledSites(changes[ENABLED_SITES_KEY].newValue || []);
      if (origin && changes[`${STORAGE_KEYS.scanPrefix}${origin}`]) setSummary(changes[`${STORAGE_KEYS.scanPrefix}${origin}`].newValue || null);
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, [origin, storage]);

  useEffect(() => {
    if (!origin || !storage) { setSummary(null); return; }
    storage.getScanSummary(origin).then(setSummary).catch(() => setSummary(null));
  }, [origin, storage]);

  async function saveProfile(next) {
    const saved = storage ? await storage.saveProfile(next) : next;
    setProfile(saved);
    setScreen(optionsPage ? 'profile' : 'dashboard');
  }
  async function toggleSite() {
    if (!tab?.id || !origin) return;
    setLoading(true); setError('');
    const host = new URL(origin).hostname;
    const scriptId = `veyro-${host.replace(/[^a-z0-9_-]/gi, '-')}`;
    const currentUrl = new URL(tab.url);
    const pattern = `${currentUrl.protocol}//${currentUrl.hostname}/*`;
    try {
      if (enabled) {
        await chrome.scripting.unregisterContentScripts({ ids: [scriptId] }).catch(() => {});
        await chrome.tabs.sendMessage(tab.id, { type: 'VEYRO_DISABLE' }).catch(() => {});
        await chrome.permissions.remove({ origins: [pattern] }).catch(() => {});
        const next = enabledSites.filter((site) => site !== origin);
        const savedSites = storage ? await storage.setEnabledSites(next) : next;
        setEnabledSites(savedSites);
        setSummary(null);
      } else {
        const granted = await chrome.permissions.request({ origins: [pattern] });
        if (!granted) throw new Error('Site access was not granted. Veyro has not scanned this website.');
        await chrome.scripting.unregisterContentScripts({ ids: [scriptId] }).catch(() => {});
        await chrome.scripting.registerContentScripts([{ id: scriptId, matches: [pattern], js: ['veyro-content.js'], runAt: 'document_idle', persistAcrossSessions: true }]);
        const next = [...new Set([...enabledSites, origin])];
        const savedSites = storage ? await storage.setEnabledSites(next) : next;
        setEnabledSites(savedSites);
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['veyro-content.js'] });
      }
    } catch (failure) {
      setError(failure?.message || 'Veyro could not update access for this website.');
    } finally { setLoading(false); }
  }
  async function scanAgain() { if (!tab?.id) return; await chrome.tabs.sendMessage(tab.id, { type: 'VEYRO_SCAN_NOW' }).catch(async () => { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['veyro-content.js'] }); }); }
  async function clearHistory() { const next = storage ? await storage.clearHistory() : []; setHistory(next); }
  async function addCompany(name) { const next = storage ? await storage.addCompany(name) : [...companies, name]; setCompanies(next); }
  async function removeCompany(name) { const next = storage ? await storage.removeCompany(name) : companies.filter((item) => item !== name); setCompanies(next); }
  async function exportData() {
    if (!storage) return;
    const backup = await storage.exportData();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `veyro-data-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click(); URL.revokeObjectURL(url);
  }
  async function clearPersonalData() {
    if (!window.confirm('Clear your Veyro profile, scan history, company blacklist and scan summaries? Enabled website permissions will remain active.')) return;
    const state = storage ? await storage.clearPersonalData() : { profile: EMPTY_PROFILE, history: [], companies, enabledSites };
    setProfile(state.profile); setHistory(state.history); setCompanies(state.companies); setSummary(null);
  }

  const content = screen === 'history' ? <HistoryScreen history={history} onClear={clearHistory} />
    : screen === 'companies' ? <CompaniesScreen companies={companies} onAdd={addCompany} onRemove={removeCompany} />
      : screen === 'profile' ? <ProfileScreen profile={profile} onSave={saveProfile} onExport={exportData} onClearData={clearPersonalData} />
        : <Dashboard tab={tab} enabled={enabled} summary={summary} loading={loading} error={error} onToggle={toggleSite} onScan={scanAgain} profile={profile} onProfile={() => setScreen('profile')} />;

  return <main className={cx('veyro-shell', optionsPage && 'options-shell')}>
    <header className="app-header"><button className="brand-lockup" onClick={() => setScreen(optionsPage ? 'profile' : 'dashboard')} aria-label="Veyro home"><span className="brand-mark">V</span><span><strong>veyro</strong><small>JOB INTELLIGENCE</small></span></button><div className="header-right"><span className="local-indicator"><i /> LOCAL ONLY</span>{!optionsPage && <button className="header-menu" onClick={() => setScreen('profile')} aria-label="Open profile settings">⚙</button>}</div></header>
    {!optionsPage && <nav className="main-nav" aria-label="Main navigation">{[{id:'dashboard',label:'Scan',icon:'⌕'},{id:'history',label:'History',icon:'↺'},{id:'companies',label:'Companies',icon:'◈'},{id:'profile',label:'Profile',icon:'◎'}].map((item) => <button key={item.id} className={cx('nav-item', screen === item.id && 'nav-active')} onClick={() => setScreen(item.id)}><span>{item.icon}</span>{item.label}{item.id === 'history' && history.length > 0 && <i>{history.length}</i>}</button>)}</nav>}
    <div className="app-content">{content}</div>
    <footer className="app-footer"><span>VEYRO <b>·</b> PRIVATE BY DESIGN</span><span>0.5.0 · AUTO SCAN</span></footer>
  </main>;
}
