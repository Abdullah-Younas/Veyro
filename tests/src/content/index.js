import { analyzeJob } from '../engine/index.js';
import { createStorageRepository, DEFAULT_PROFILE, STORAGE_KEYS } from '../storage/repository.js';

(() => {
  if (window.__VEYRO_CONTENT_RUNNING__) return;
  window.__VEYRO_CONTENT_RUNNING__ = true;

  const STYLE_ID = 'veyro-overlay-style';
  const storage = createStorageRepository(chrome.storage.local);
  const HISTORY_KEY = STORAGE_KEYS.history;
  const PROFILE_KEY = STORAGE_KEYS.profile;
  const BLACKLIST_KEY = STORAGE_KEYS.companies;
  const analyzedSignatures = new WeakMap();
  const overlaySignatures = new WeakMap();
  const decorated = new Set();
  let profile = null;
  let blacklist = [];
  let knownFingerprints = [];
  let observer = null;
  let debounceTimer = null;
  let stopped = false;
  let lastSummary = null;

  const SELECTORS = [
    'article', '[role="article"]', 'li', '[data-job-id]', '[data-testid*="job-card" i]',
    '[class*="job-card" i]', '[class*="job-card-container" i]',
    '[class*="job-listing" i]', '[class*="job-result" i]', '[class*="job-item" i]',
    '[class*="job_post" i]', '[class*="jobpost" i]'
  ].join(',');
  const JOB_LINK = /\/(jobs?|careers?|positions?|openings?|roles?|vacancies?)\//i;
  const JOB_WORDS = /\b(remote|hybrid|on[- ]site|full[- ]time|part[- ]time|contract|freelance|internship|engineer|developer|designer|product manager|data analyst|employment|salary|apply now)\b/i;

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      [data-veyro-card="true"] { position: relative !important; }
      [data-veyro-card="true"][data-veyro-status="restricted"] { outline: 2px solid rgba(239, 86, 75, .88) !important; outline-offset: -2px !important; }
      [data-veyro-card="true"][data-veyro-status="eligible"] { outline: 1px solid rgba(95, 174, 116, .72) !important; outline-offset: -1px !important; }
      [data-veyro-card="true"][data-veyro-status="uncertain"] { outline: 1px solid rgba(205, 161, 78, .78) !important; outline-offset: -1px !important; }
      #veyro-page-indicator { position: fixed; right: 14px; bottom: 14px; z-index: 2147483646; }
    `;
    document.documentElement.appendChild(style);
  }

  function textOf(element) {
    return (element?.innerText || element?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function extractField(card, selectors) {
    for (const selector of selectors) {
      const node = card.querySelector(selector);
      const value = textOf(node);
      if (value && value.length < 180) return value;
    }
    return '';
  }

  function extractListing(card) {
    const description = textOf(card).slice(0, 14000);
    const title = extractField(card, ['h1', 'h2', 'h3', '[class*="title" i]', '[data-testid*="title" i]']);
    const company = extractField(card, ['[class*="company" i]', '[data-testid*="company" i]', '[class*="employer" i]']);
    const location = extractField(card, ['[class*="location" i]', '[data-testid*="location" i]', '[class*="remote" i]']);
    return { title, company, location, description };
  }

  function isJobCard(card) {
    if (!(card instanceof Element) || card.closest('[data-veyro-overlay]')) return false;
    const text = textOf(card);
    if (text.length < 45 || text.length > 16000) return false;
    const classHint = `${card.className || ''} ${card.getAttribute('data-testid') || ''}`;
    const hasJobClass = /job|career|position|opening|vacanc/i.test(classHint);
    const hasJobLink = Boolean(card.querySelector('a[href]') && [...card.querySelectorAll('a[href]')].some((a) => JOB_LINK.test(a.getAttribute('href') || '')));
    const hasJobLanguage = JOB_WORDS.test(text);
    return hasJobClass || (hasJobLink && hasJobLanguage) || (card.matches('article,[role="article"]') && hasJobLanguage && text.length > 120);
  }

  function collectCards() {
    const candidates = [...document.querySelectorAll(SELECTORS)].filter(isJobCard);
    const filtered = candidates.filter((candidate) => !candidates.some((other) => other !== candidate && candidate.contains(other) && textOf(other).length >= 45));
    if (filtered.length) return filtered;

    // Generic job-detail-page fallback. It only runs on URLs that look like a job page.
    if (JOB_LINK.test(location.pathname) && JOB_WORDS.test(textOf(document.body))) {
      const main = document.querySelector('main,[role="main"],article') || document.body;
      if (textOf(main).length >= 100) return [main];
    }
    return [];
  }

  function safeText(node, value) { node.textContent = value; return node; }

  function removeDecoration(card) {
    card.querySelectorAll(':scope > [data-veyro-overlay="true"]').forEach((node) => node.remove());
    card.removeAttribute('data-veyro-card');
    card.removeAttribute('data-veyro-status');
    decorated.delete(card);
  }

  function decorate(card, listing, report, isBlacklisted) {
    const status = isBlacklisted ? 'restricted' : report.eligibility.status;
    const signature = `${status}|${listing.title}|${listing.company}|${listing.location}|${listing.description.slice(0, 500)}|${JSON.stringify(profile)}`;
    if (overlaySignatures.get(card) === signature && card.querySelector(':scope > [data-veyro-overlay="true"]')) return;
    overlaySignatures.set(card, signature);
    removeDecoration(card);
    card.setAttribute('data-veyro-card', 'true');
    card.setAttribute('data-veyro-status', status);
    const host = document.createElement('div');
    host.setAttribute('data-veyro-overlay', 'true');
    host.style.cssText = 'position:absolute;inset:0;z-index:2147483000;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .veil { position:absolute; inset:0; pointer-events:none; border-radius:inherit; background:var(--veyro-tint); }
      .veil.restricted { --veyro-tint:rgba(196,48,42,.075); }
      .veil.eligible { --veyro-tint:rgba(57,143,81,.025); }
      .veil.uncertain { --veyro-tint:rgba(191,143,45,.045); }
      .tag { position:absolute; top:7px; right:7px; display:flex; align-items:center; gap:6px; border:1px solid var(--border); border-radius:999px; padding:5px 9px; background:#171714f2; color:var(--ink); font:600 11px/1.2 system-ui,sans-serif; box-shadow:0 2px 12px #0004; pointer-events:auto; }
      .tag.restricted { --border:#a94d43; --ink:#ffd0c9; }
      .tag.eligible { --border:#477d53; --ink:#c8f0cf; }
      .tag.uncertain { --border:#92763d; --ink:#f0dca9; }
      .dot { width:7px;height:7px;border-radius:50%;background:currentColor; }
      button { border:0; background:transparent; color:inherit; font:inherit; cursor:pointer; padding:0; }
      .details { display:none; position:absolute; top:36px; right:7px; width:min(310px,calc(100% - 14px)); max-height:240px; overflow:auto; box-sizing:border-box; border:1px solid #514b3c; border-radius:9px; padding:11px; background:#191916; color:#eee9de; box-shadow:0 8px 30px #0008; font:12px/1.5 system-ui,sans-serif; pointer-events:auto; }
      .details.open { display:block; }
      .details strong { display:block; margin-bottom:6px; color:#e5d2ad; }
      .details p { margin:6px 0; color:#d1cabe; }
      .evidence { margin-top:7px; padding:7px; border-left:2px solid #c75b50; background:#28201e; color:#f0c6bf; overflow-wrap:anywhere; }
      .uncertain .evidence { border-color:#b18b42; background:#29251c; color:#ead9af; }
      .close { margin-top:8px; color:#cdb88f; }
    `;
    const veil = document.createElement('div');
    veil.className = `veil ${status}`;
    const tag = document.createElement('div');
    tag.className = `tag ${status}`;
    const dot = document.createElement('span'); dot.className = 'dot';
    const label = document.createElement('span');
    label.textContent = isBlacklisted ? 'Blacklisted' : status[0].toUpperCase() + status.slice(1);
    const detailsButton = document.createElement('button'); detailsButton.type = 'button'; detailsButton.textContent = 'Why?'; detailsButton.setAttribute('aria-label', 'Show Veyro eligibility evidence');
    tag.append(dot, label, detailsButton);
    const details = document.createElement('div'); details.className = `details ${status === 'uncertain' ? 'uncertain' : ''}`;
    const heading = document.createElement('strong');
    heading.textContent = isBlacklisted ? 'Company is on your Veyro blacklist' : status === 'restricted' ? 'Conflicts with your profile' : status === 'eligible' ? 'No direct conflict detected' : 'Not enough information';
    details.appendChild(heading);
    const findings = isBlacklisted ? [{ explanation: `${listing.company || 'This employer'} is on your local company blacklist.` }] : (status === 'restricted' ? report.eligibility.blockers : status === 'uncertain' ? report.eligibility.uncertainties : report.eligibility.supporting);
    (findings || []).slice(0, 4).forEach((finding) => { const p = document.createElement('p'); safeText(p, finding.explanation); details.appendChild(p); });
    const evidence = (report.evidence || []).filter((item) => status === 'restricted' ? item.polarity === 'negative' : status === 'uncertain' ? item.polarity !== 'positive' : item.polarity === 'positive').slice(0, 3);
    evidence.forEach((item) => { const quote = document.createElement('div'); quote.className = 'evidence'; safeText(quote, `“${item.matchedText || item.text}”`); details.appendChild(quote); });
    const close = document.createElement('button'); close.className = 'close'; close.textContent = 'Close'; close.type = 'button'; details.appendChild(close);
    detailsButton.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); details.classList.toggle('open'); });
    close.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); details.classList.remove('open'); });
    shadow.append(style, veil, tag, details);
    card.appendChild(host);
    decorated.add(card);
  }

  async function persistResult(card, listing, report, isBlacklisted) {
    if (!chrome?.storage?.local) return;
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      fingerprint: report.fingerprint,
      title: listing.title || 'Job listing',
      company: listing.company || 'Company not identified',
      location: listing.location || '',
      url: location.href,
      status: isBlacklisted ? 'restricted' : report.eligibility.status,
      explanation: isBlacklisted ? 'Company is on your blacklist.' : report.summary,
      when: new Date().toISOString()
    };
    const result = await storage.addHistory(entry);
    knownFingerprints = result.history.map((item) => item.fingerprint).filter(Boolean);
  }

  async function scan() {
    if (stopped || !profile) return;
    addStyles();
    const cards = collectCards();
    const counts = { scanned: 0, eligible: 0, restricted: 0, uncertain: 0 };
    for (const card of cards) {
      const listing = extractListing(card);
      if (!listing.description) continue;
      const signature = `${listing.title}|${listing.company}|${listing.location}|${listing.description.slice(0, 500)}|${JSON.stringify(profile)}`;
      const previous = analyzedSignatures.get(card);
      let report = card.__veyroReport;
      let needsHistoryWrite = false;
      if (previous !== signature || !report) {
        try {
          report = analyzeJob(listing, profile, { knownFingerprints });
          card.__veyroReport = report;
          analyzedSignatures.set(card, signature);
          needsHistoryWrite = true;
        } catch (error) {
          console.warn('[Veyro] Could not analyze a detected listing.', error);
          continue;
        }
      }
      const companyKey = (listing.company || '').trim().toLowerCase();
      const isBlacklisted = companyKey && blacklist.some((name) => name.trim().toLowerCase() === companyKey);
      decorate(card, listing, report, Boolean(isBlacklisted));
      const status = isBlacklisted ? 'restricted' : report.eligibility.status;
      counts.scanned += 1;
      counts[status] += 1;
      if (needsHistoryWrite) await persistResult(card, listing, report, Boolean(isBlacklisted));
    }
    const summary = { origin: location.origin, hostname: location.hostname, url: location.href, title: document.title, ...counts, updatedAt: new Date().toISOString() };
    lastSummary = summary;
    await storage.setScanSummary(location.origin, summary).catch(() => {});
    chrome.runtime.sendMessage({ type: 'VEYRO_SCAN_SUMMARY', summary }).catch(() => {});
  }

  function scheduleScan() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => void scan(), 350);
  }

  function cleanup() {
    stopped = true;
    observer?.disconnect();
    chrome.runtime.onMessage.removeListener(handleMessage);
    chrome.storage.onChanged.removeListener(handleStorageChange);
    clearTimeout(debounceTimer);
    decorated.forEach(removeDecoration);
    document.getElementById(STYLE_ID)?.remove();
    window.__VEYRO_CONTENT_RUNNING__ = false;
  }

  const handleMessage = (message) => {
    if (message?.type === 'VEYRO_DISABLE') cleanup();
    if (message?.type === 'VEYRO_SCAN_NOW') scheduleScan();
    if (message?.type === 'VEYRO_GET_SUMMARY') chrome.runtime.sendMessage({ type: 'VEYRO_SCAN_SUMMARY', summary: lastSummary }).catch(() => {});
  };
  const handleStorageChange = (changes, area) => {
    if (area !== 'local') return;
    if (changes[PROFILE_KEY]) profile = changes[PROFILE_KEY].newValue || profile;
    if (changes[BLACKLIST_KEY]) blacklist = changes[BLACKLIST_KEY].newValue || [];
    if (changes[HISTORY_KEY]) knownFingerprints = (changes[HISTORY_KEY].newValue || []).map((item) => item.fingerprint).filter(Boolean);
    if (changes[PROFILE_KEY] || changes[BLACKLIST_KEY] || changes[HISTORY_KEY]) scheduleScan();
  };
  chrome.runtime.onMessage.addListener(handleMessage);
  chrome.storage.onChanged.addListener(handleStorageChange);

  Promise.all([storage.getProfile(), storage.getCompanies(), storage.getHistory()]).then(([savedProfile, savedBlacklist, savedHistory]) => {
    profile = savedProfile || DEFAULT_PROFILE;
    blacklist = savedBlacklist || [];
    knownFingerprints = savedHistory.map((item) => item.fingerprint).filter(Boolean);
    if (stopped) return;
    void scan();
    observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }).catch((error) => console.warn('[Veyro] Local profile could not be loaded.', error));
})();
