import React, { useMemo, useState } from 'react';
import { analyzeJob } from '../engine/index.js';
import { COUNTRIES } from '../engine/countries.js';
import '../styles/index.css';

const EMPTY_PROFILE = {
  countryOfResidence: 'Pakistan',
  workAuthorizationCountries: ['PK'],
  timezone: 'Asia/Karachi',
  requiresVisaSponsorship: false,
  willingToRelocate: false,
  willingToWorkOnsite: true,
  willingToWorkHybrid: true,
  preferredEmploymentTypes: ['full_time', 'contract']
};

const TIMEZONES = [
  'Asia/Karachi', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Berlin',
  'Europe/Paris', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'America/Toronto', 'Australia/Sydney', 'Asia/Singapore', 'Asia/Tokyo', 'UTC'
];

const NAV = [
  { id: 'analyze', label: 'Analyze', icon: '⌕' },
  { id: 'history', label: 'History', icon: '↺' },
  { id: 'companies', label: 'Companies', icon: '◈' },
  { id: 'profile', label: 'Profile', icon: '◎' }
];

function cx(...parts) { return parts.filter(Boolean).join(' '); }
function pretty(value = '') {
  return String(value).replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function StatusPill({ status }) {
  const labels = { eligible: 'Eligible', restricted: 'Restricted', uncertain: 'Uncertain' };
  return <span className={`status-pill status-${status || 'uncertain'}`}><i />{labels[status] || 'Uncertain'}</span>;
}
function Field({ label, hint, children }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}
function Toggle({ checked, onChange, label, description }) {
  return <label className="toggle-row"><span className="toggle-copy"><strong>{label}</strong>{description && <small>{description}</small>}</span><input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} /><span className="toggle-track" /></label>;
}
function SectionTitle({ eyebrow, title, detail, action }) {
  return <div className="section-title"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2>{title}</h2>{detail && <p className="muted section-detail">{detail}</p>}</div>{action}</div>;
}
function Metric({ label, value, tone = '' }) {
  return <div className="metric"><span>{label}</span><strong className={tone}>{value}</strong></div>;
}

function ResultView({ report, onBack, onNew }) {
  const [showAllEvidence, setShowAllEvidence] = useState(false);
  if (!report) return null;
  const evidence = report.evidence || [];
  const visibleEvidence = showAllEvidence ? evidence : evidence.slice(0, 5);
  const blockerCount = report.eligibility?.blockers?.length || 0;
  const uncertaintyCount = report.eligibility?.uncertainties?.length || 0;
  const positiveCount = report.eligibility?.supporting?.length || 0;
  const facts = [
    ['Work arrangement', (report.employment?.arrangements || []).map(pretty).join(', ') || 'Not stated'],
    ['Geographic scope', pretty(report.employment?.geographicScope || 'unspecified')],
    ['Visa sponsorship', pretty(report.requirements?.visaSponsorship || 'not stated')],
    ['Work authorization', pretty(report.requirements?.workAuthorization || 'not stated')],
    ['Timezone', pretty(report.requirements?.timezone || 'not stated')]
  ];
  return <div className="screen-stack result-screen">
    <button className="back-link" onClick={onBack}>← Back to analyzer</button>
    <div className="result-hero">
      <div className="result-orbit">V</div>
      <div className="result-hero-copy"><p className="eyebrow">Eligibility assessment</p><StatusPill status={report.eligibility?.status} /><h2>{report.eligibility?.status === 'eligible' ? 'No direct conflicts found' : report.eligibility?.status === 'restricted' ? 'This role has a blocker' : 'More information is needed'}</h2><p>{report.summary}</p></div>
    </div>
    <div className="metric-grid">
      <Metric label="Conflicts" value={blockerCount} tone={blockerCount ? 'tone-red' : ''} />
      <Metric label="Matched signals" value={positiveCount} tone="tone-green" />
      <Metric label="Unresolved" value={uncertaintyCount} tone={uncertaintyCount ? 'tone-amber' : ''} />
    </div>
    <section className="panel">
      <div className="panel-heading"><div><p className="eyebrow">Assessment details</p><h3>What Veyro found</h3></div><span className="subtle-count">{facts.length} checks</span></div>
      <div className="fact-list">{facts.map(([label, value]) => <div className="fact-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      {report.employment?.officeAttendance?.length > 0 && <div className="inline-note">Office attendance: {report.employment.officeAttendance.join(', ')}</div>}
      {report.employment?.relocation && report.employment.relocation !== 'not_stated' && <div className="inline-note">Relocation: {pretty(report.employment.relocation)}</div>}
    </section>
    {blockerCount > 0 && <section className="finding-card finding-danger"><div className="finding-heading"><span className="finding-icon">!</span><div><p className="eyebrow">Conflicts with your profile</p><h3>{blockerCount} restriction{blockerCount === 1 ? '' : 's'} detected</h3></div></div>{report.eligibility.blockers.map((item, index) => <p className="finding-copy" key={`${item.code}-${index}`}>{item.explanation}</p>)}</section>}
    {uncertaintyCount > 0 && <section className="finding-card finding-warning"><div className="finding-heading"><span className="finding-icon">?</span><div><p className="eyebrow">Needs confirmation</p><h3>Unresolved requirements</h3></div></div>{report.eligibility.uncertainties.map((item, index) => <p className="finding-copy" key={`${item.code}-${index}`}>{item.explanation}</p>)}</section>}
    {positiveCount > 0 && <section className="finding-card finding-positive"><div className="finding-heading"><span className="finding-icon">✓</span><div><p className="eyebrow">Matches your profile</p><h3>Positive signals</h3></div></div>{report.eligibility.supporting.map((item, index) => <p className="finding-copy" key={`${item.code}-${index}`}>{item.explanation}</p>)}</section>}
    <section className="panel">
      <div className="panel-heading"><div><p className="eyebrow">Traceable evidence</p><h3>Exact matched text</h3></div><span className="subtle-count">{evidence.length} signals</span></div>
      {evidence.length === 0 ? <p className="empty-copy">No specific evidence phrases were detected. That does not mean the role is worldwide or unrestricted.</p> : <div className="evidence-list">{visibleEvidence.map((item, index) => <article className="evidence-item" key={`${item.category}-${item.index}-${index}`}><div className="evidence-top"><span className="evidence-category">{pretty(item.category)}</span><span className={`confidence confidence-${item.polarity}`}>{Math.round((item.confidence || 0) * 100)}% confidence</span></div><blockquote>“{item.matchedText || item.text}”</blockquote><p>{item.explanation}</p>{item.matchedText && item.text && item.text !== item.matchedText && <details><summary>View full source sentence</summary><p className="source-sentence">{item.text}</p></details>}</article>)}</div>}
      {evidence.length > 5 && <button className="text-button" onClick={() => setShowAllEvidence((value) => !value)}>{showAllEvidence ? 'Show less' : `Show all ${evidence.length} signals`}</button>}
    </section>
    {(report.quality?.signals?.length > 0 || report.quality?.age?.status !== 'unknown' || report.quality?.duplicate?.isDuplicate) && <section className="panel"><div className="panel-heading"><div><p className="eyebrow">Listing quality</p><h3>Additional signals</h3></div></div><div className="quality-list">{report.quality.signals?.map((signal) => <div className="quality-row" key={signal.type}><span className="quality-dot" />{signal.explanation}</div>)}{report.quality.age?.status !== 'unknown' && <div className="quality-row"><span className="quality-dot" />Listing age: {report.quality.age.daysOld} days ({pretty(report.quality.age.status)})</div>}{report.quality.duplicate?.isDuplicate && <div className="quality-row"><span className="quality-dot" />This listing matches an item in the known fingerprint set.</div>}</div></section>}
    <div className="result-actions"><button className="button-secondary" onClick={onBack}>Edit description</button><button className="button-primary" onClick={onNew}>Analyze another <span>→</span></button></div>
    <p className="disclaimer">Veyro provides evidence-based screening, not legal or immigration advice. Confirm requirements with the employer.</p>
  </div>;
}

function Analyzer({ profile, onAnalyze, busy, initial = {} }) {
  const [title, setTitle] = useState(initial.title || '');
  const [company, setCompany] = useState(initial.company || '');
  const [location, setLocation] = useState(initial.location || '');
  const [description, setDescription] = useState(initial.description || '');
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    if (description.trim().length < 30) { setError('Add a little more detail. Paste at least 30 characters so Veyro has evidence to evaluate.'); return; }
    setError('');
    onAnalyze({ title, company, location, description }, profile);
  }
  return <div className="screen-stack">
    <div className="welcome-block"><div className="welcome-top"><span className="eyebrow">JOB LISTING INTELLIGENCE</span><span className="privacy-chip"><span /> Local analysis</span></div><h1>Find out where<br/>you <em>actually</em> qualify.</h1><p>Understand location, work authorization and employment requirements before you spend time applying.</p></div>
    <div className="profile-strip"><div className="profile-avatar">{profile.countryOfResidence === 'Pakistan' ? 'PK' : (COUNTRIES.find((country) => country.name === profile.countryOfResidence)?.code || '—')}</div><div className="profile-strip-copy"><strong>{profile.countryOfResidence || 'Country not set'}</strong><span>{profile.timezone || 'Timezone not set'} · {profile.requiresVisaSponsorship ? 'Sponsorship needed' : 'No sponsorship requirement'}</span></div><span className="profile-ready">PROFILE</span></div>
    <form className="panel analyzer-form" onSubmit={submit}>
      <div className="panel-heading"><div><p className="eyebrow">01 / INPUT</p><h3>Analyze a job listing</h3></div><span className="optional-label">Optional details</span></div>
      <div className="two-fields"><Field label="Job title"><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Frontend Engineer" /></Field><Field label="Company"><input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Company name" /></Field></div>
      <Field label="Listed location"><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="e.g. Remote, United States" /></Field>
      <Field label="Job description" hint="Paste the full description where possible. Exact phrases are retained as evidence."><textarea className="job-textarea" value={description} onChange={(event) => setDescription(event.target.value)} placeholder={'Paste the job description here…\n\nInclude location, eligibility, work authorization, sponsorship and timezone details if available.'} rows={9} /></Field>
      {error && <p className="form-error">{error}</p>}
      <div className="analyzer-footer"><span>{description.length.toLocaleString()} characters</span><button className="button-primary" type="submit" disabled={busy}>{busy ? 'Analyzing…' : 'Analyze listing'} <span>↗</span></button></div>
    </form>
    <div className="trust-row"><span>◇</span><p>Your job description stays on this device. No AI service or external API is used.</p></div>
    <div className="quick-explainer"><span className="eyebrow">HOW IT WORKS</span><div className="steps"><div><b>01</b><span>Paste a listing</span></div><div><b>02</b><span>Check evidence</span></div><div><b>03</b><span>Decide with context</span></div></div></div>
  </div>;
}

function HistoryScreen({ history, onOpen, onClear }) {
  return <div className="screen-stack"><SectionTitle eyebrow="YOUR ACTIVITY" title="Analysis history" detail="Recent checks in this session." action={history.length > 0 && <button className="text-button" onClick={onClear}>Clear</button>} />
    {history.length === 0 ? <div className="empty-state"><div className="empty-symbol">↺</div><h3>No analyses yet</h3><p>Jobs you analyze will appear here during this session.</p><button className="button-primary" onClick={() => onOpen(null)}>Analyze a listing →</button></div> : <div className="history-list">{history.map((item) => <button className="history-item" key={item.id} onClick={() => onOpen(item)}><div className="history-mark">{(item.company || item.title || 'J').slice(0, 1).toUpperCase()}</div><div className="history-copy"><strong>{item.title || 'Untitled position'}</strong><span>{item.company || 'Company not specified'} · {item.when}</span></div><StatusPill status={item.report.eligibility.status} /><span className="history-arrow">→</span></button>)}</div>}
  </div>;
}

function CompaniesScreen({ companies, onAdd, onRemove }) {
  const [name, setName] = useState('');
  function submit(event) { event.preventDefault(); if (name.trim()) { onAdd(name.trim()); setName(''); } }
  return <div className="screen-stack"><SectionTitle eyebrow="PERSONAL FILTERS" title="Company blacklist" detail="Keep track of employers you prefer to avoid." />
    <form className="panel blacklist-form" onSubmit={submit}><Field label="Company name"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter a company name" /></Field><button className="button-primary button-full" type="submit" disabled={!name.trim()}>Add to blacklist <span>＋</span></button><p className="field-hint">Blacklist entries are currently kept in this open session. Persistent storage arrives in Milestone 4.</p></form>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">BLOCKLIST</p><h3>{companies.length} compan{companies.length === 1 ? 'y' : 'ies'}</h3></div></div>{companies.length === 0 ? <p className="empty-copy">No companies added. Add an employer above to keep a local note.</p> : <div className="company-list">{companies.map((company) => <div className="company-row" key={company}><div className="company-monogram">{company.slice(0, 1).toUpperCase()}</div><strong>{company}</strong><button className="icon-button" onClick={() => onRemove(company)} aria-label={`Remove ${company}`}>×</button></div>)}</div>}</section>
  </div>;
}

function ProfileScreen({ profile, onSave }) {
  const [draft, setDraft] = useState(profile);
  const [countryQuery, setCountryQuery] = useState('');
  const countries = useMemo(() => COUNTRIES.filter((country) => country.name.toLowerCase().includes(countryQuery.toLowerCase()) || country.code.toLowerCase().includes(countryQuery.toLowerCase())), [countryQuery]);
  function update(key, value) { setDraft((current) => ({ ...current, [key]: value })); }
  function toggleAuthorization(code) { update('workAuthorizationCountries', draft.workAuthorizationCountries.includes(code) ? draft.workAuthorizationCountries.filter((item) => item !== code) : [...draft.workAuthorizationCountries, code]); }
  function toggleEmployment(type) { update('preferredEmploymentTypes', draft.preferredEmploymentTypes.includes(type) ? draft.preferredEmploymentTypes.filter((item) => item !== type) : [...draft.preferredEmploymentTypes, type]); }
  return <div className="screen-stack"><SectionTitle eyebrow="CANDIDATE SETTINGS" title="Your profile" detail="Eligibility is evaluated against these preferences." />
    <section className="panel profile-form"><div className="panel-heading"><div><p className="eyebrow">01 / LOCATION</p><h3>Where you are based</h3></div></div>
      <Field label="Country of residence"><select value={draft.countryOfResidence} onChange={(event) => update('countryOfResidence', event.target.value)}>{COUNTRIES.map((country) => <option key={country.code} value={country.name}>{country.name}</option>)}</select></Field>
      <Field label="Timezone" hint="Use an IANA timezone identifier."><select value={draft.timezone} onChange={(event) => update('timezone', event.target.value)}>{TIMEZONES.map((timezone) => <option key={timezone} value={timezone}>{timezone.replaceAll('_', ' ')}</option>)}</select></Field>
      <div className="field"><span className="field-label">Countries where you have work authorization</span><input className="country-search" value={countryQuery} onChange={(event) => setCountryQuery(event.target.value)} placeholder="Search countries…" /><div className="authorization-picker">{countries.slice(0, 18).map((country) => <label className="check-chip" key={country.code}><input type="checkbox" checked={draft.workAuthorizationCountries.includes(country.code)} onChange={() => toggleAuthorization(country.code)} /><span>{country.name}</span></label>)}</div><span className="field-hint">Residence and work authorization are separate. Select only countries where you already have the right to work.</span></div>
    </section>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">02 / MOBILITY</p><h3>Work preferences</h3></div></div>
      <Toggle label="Willing to relocate" description="Consider jobs requiring a move." checked={draft.willingToRelocate} onChange={(value) => update('willingToRelocate', value)} />
      <Toggle label="Open to on-site roles" checked={draft.willingToWorkOnsite} onChange={(value) => update('willingToWorkOnsite', value)} />
      <Toggle label="Open to hybrid roles" checked={draft.willingToWorkHybrid} onChange={(value) => update('willingToWorkHybrid', value)} />
      <Toggle label="I require visa sponsorship" description="Flag listings that explicitly cannot sponsor." checked={draft.requiresVisaSponsorship} onChange={(value) => update('requiresVisaSponsorship', value)} />
    </section>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">03 / EMPLOYMENT</p><h3>Preferred job types</h3></div></div><div className="employment-chips">{['full_time', 'part_time', 'contract', 'freelance', 'internship', 'temporary', 'permanent'].map((type) => <label className="check-chip" key={type}><input type="checkbox" checked={draft.preferredEmploymentTypes.includes(type)} onChange={() => toggleEmployment(type)} /><span>{pretty(type)}</span></label>)}</div><p className="field-hint">Preferences are displayed in your profile; they do not automatically disqualify a listing.</p></section>
    <div className="sticky-save"><span>Changes are not saved between sessions yet.</span><button className="button-primary" onClick={() => onSave(draft)}>Apply profile <span>✓</span></button></div>
  </div>;
}

export default function App({ optionsPage = false }) {
  const [screen, setScreen] = useState(optionsPage ? 'profile' : 'analyze');
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [report, setReport] = useState(null);
  const [lastListing, setLastListing] = useState(null);
  const [history, setHistory] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [busy, setBusy] = useState(false);
  function analyze(listing, currentProfile) {
    setBusy(true);
    try {
      const result = analyzeJob(listing, currentProfile, { knownFingerprints: history.map((item) => item.report.fingerprint).filter(Boolean) });
      setReport(result);
      setLastListing(listing);
      setHistory((items) => [{ id: `${Date.now()}-${Math.random()}`, ...listing, report: result, when: new Date().toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }, ...items].slice(0, 30));
      setScreen('result');
    } catch (error) {
      console.error('Veyro analysis failed:', error);
      window.alert('Veyro could not analyze this listing. Check the description and try again.');
    } finally { setBusy(false); }
  }
  function openHistory(item) { if (!item) { setScreen('analyze'); return; } setReport(item.report); setLastListing(item); setScreen('result'); }
  const content = screen === 'result' ? <ResultView report={report} onBack={() => setScreen('analyze')} onNew={() => { setReport(null); setLastListing(null); setScreen('analyze'); }} />
    : screen === 'history' ? <HistoryScreen history={history} onOpen={openHistory} onClear={() => setHistory([])} />
      : screen === 'companies' ? <CompaniesScreen companies={companies} onAdd={(name) => setCompanies((items) => items.some((item) => item.toLowerCase() === name.toLowerCase()) ? items : [...items, name])} onRemove={(name) => setCompanies((items) => items.filter((item) => item !== name))} />
        : screen === 'profile' ? <ProfileScreen profile={profile} onSave={(next) => { setProfile(next); setScreen(optionsPage ? 'profile' : 'analyze'); }} />
          : <Analyzer key={lastListing ? 'fresh' : 'analyzer'} profile={profile} onAnalyze={analyze} busy={busy} initial={lastListing || {}} />;
  return <main className={cx('veyro-shell', optionsPage && 'options-shell')}>
    <header className="app-header"><button className="brand-lockup" onClick={() => { setScreen('analyze'); setReport(null); }} aria-label="Veyro home"><span className="brand-mark">V</span><span><strong>veyro</strong><small>JOB INTELLIGENCE</small></span></button><div className="header-right"><span className="local-indicator"><i /> LOCAL ONLY</span><button className="header-menu" onClick={() => setScreen('profile')} aria-label="Open profile settings">⚙</button></div></header>
    {!optionsPage && <nav className="main-nav" aria-label="Main navigation">{NAV.map((item) => <button key={item.id} className={cx('nav-item', screen === item.id || (screen === 'result' && item.id === 'analyze') ? 'nav-active' : '')} onClick={() => { setScreen(item.id); if (item.id !== 'analyze') setReport(null); }}><span>{item.icon}</span>{item.label}{item.id === 'history' && history.length > 0 && <i>{history.length}</i>}</button>)}</nav>}
    <div className="app-content">{content}</div>
    <footer className="app-footer"><span>VEYRO <b>·</b> PRIVATE BY DESIGN</span><span>0.3.0 · MVP</span></footer>
  </main>;
}
