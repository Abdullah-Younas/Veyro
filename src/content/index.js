import { analyzeJob } from '../engine/index.js';
import { createStorageRepository, DEFAULT_PROFILE, STORAGE_KEYS } from '../storage/repository.js';
import { detectATS, normalizeATSJobs } from '../integrations/ats.js';
import { matchResumeToJob, combineJobAssessment } from '../resume/analyzeResume.js';

(() => {
  const integration = detectATS(location.href);
  if (!integration) return;
  const runningKey = `__VEYRO_${integration.id.toUpperCase()}_RUNNING__`;
  if (window[runningKey]) return;
  const searchPage = integration.searchPage === true;
  window[runningKey] = true;

  const storage = createStorageRepository(chrome.storage.local);
  const boardToken = integration.board;
  const detailMatch = location.pathname.match(/\/jobs\/(\d+)/i) || location.search.match(/[?&]gh_jid=(\d+)/i);
  const detailId = detailMatch ? String(detailMatch[1]) : null;
  const overlayByCard = new WeakMap();
  const decorated = new Set();
  let profile = null;
  let resumeProfile = null;
  let configured = false;
  let blacklist = [];
  let jobsById = new Map();
  let observer;
  let timer;
  let stopped = false;
  let lastSummary = null;
  const persistedFingerprints = new Set();

  const htmlToText = (html = '') => {
    const parsed = new DOMParser().parseFromString(String(html), 'text/html');
    return (parsed.body?.innerText || parsed.body?.textContent || '').replace(/\s+/g, ' ').trim();
  };
  const textOf = (node) => (node?.innerText || node?.textContent || '').replace(/\s+/g, ' ').trim();
  const assessListing = (listing) => { const report = analyzeJob(listing, profile); report.resumeMatch = matchResumeToJob(listing, resumeProfile); report.assessment = combineJobAssessment(report.eligibility, report.resumeMatch); if (report.assessment.reason === 'resume_match_needs_review') report.summary = 'No direct eligibility conflict was found, but the resume does not show enough matching evidence to make a confident recommendation. Review the WHY? details; missing keywords do not prove missing ability.'; return report; };
  const getJobId = (node) => {
    const link = node.matches?.('a[href]') ? node : node.querySelector?.('a[href]');
    const href = link?.getAttribute('href') || '';
    if (integration.id === 'greenhouse') {
      const match = href.match(/\/jobs\/(\d+)/i) || href.match(/[?&]gh_jid=(\d+)/i);
      if (match) return String(match[1]);
    }
    try {
      const path = new URL(href, location.origin).pathname.split('/').filter(Boolean);
      if (path.length) return String(path[path.length - 1]);
    } catch {}
    const dataId = node.getAttribute?.('data-job-id') || node.querySelector?.('[data-job-id]')?.getAttribute('data-job-id');
    return dataId ? String(dataId) : null;
  };
  const cardFor = (anchor) => {
    const candidate = anchor.closest('[data-job-id], [data-testid*="job" i], article, li, .posting, .opening, [class*="opening" i], [class*="job" i]');
    return candidate === anchor ? anchor.parentElement : (candidate || anchor.parentElement);
  };

  function collectCards() {
    if (integration.id === 'greenhouse' && detailId) {
      const main = document.querySelector('main, [role="main"], article') || document.body;
      return main ? [{ card: main, id: detailId }] : [];
    }
    const found = new Map();
    const selector = integration.id === 'greenhouse' ? 'a[href*="/jobs/"]'
      : integration.id === 'workable' ? 'a[href*="/j/"], a[href*="/jobs/"]'
      : 'a[href]';
    document.querySelectorAll(selector).forEach((anchor) => {
      const id = getJobId(anchor);
      if (!id || !jobsById.has(id)) return;
      const card = cardFor(anchor);
      if (card && !card.closest('[data-veyro-overlay]')) found.set(id, card);
    });
    return [...found].map(([id, card]) => ({ id, card }));
  }

  function listingFrom(job) {
    if (integration.id !== 'greenhouse') {
      return {
        title: job.title || 'Job listing',
        company: job.company || document.title.replace(/\s*[-|].*$/, '').trim() || 'Company not identified',
        location: job.location || '',
        description: htmlToText(job.description || ''),
        url: job.url || location.href,
        postedAt: job.postedAt || null,
        source: `${integration.id[0].toUpperCase()}${integration.id.slice(1)} public job board`
      };
    }
    const locationName = job.location?.name || (Array.isArray(job.offices) ? job.offices.map((office) => office.name).filter(Boolean).join(', ') : '');
    const description = htmlToText(job.content || '');
    const metadata = [job.departments?.map((item) => item.name).join(', '), job.offices?.map((item) => item.name).join(', ')].filter(Boolean).join(' | ');
    return {
      title: job.title || 'Job listing',
      company: job.company_name || document.title.replace(/\s*[-|].*$/, '').trim() || 'Company not identified',
      location: locationName,
      description: [description, metadata].filter(Boolean).join('\n'),
      url: job.absolute_url || location.href,
      postedAt: job.updated_at || job.created_at || null,
      source: 'Greenhouse Job Board API'
    };
  }

  function removeOverlay(card) {
    card.querySelectorAll(':scope > [data-veyro-overlay="true"]').forEach((node) => node.remove());
    card.removeAttribute('data-veyro-status');
    decorated.delete(card);
  }

  function decorate(card, listing, report, blacklisted) {
    const status = blacklisted ? 'restricted' : (report.assessment?.status || report.eligibility.status);
    const signature = `${status}|${listing.title}|${listing.company}|${JSON.stringify(profile)}|${JSON.stringify(resumeProfile)}`;
    if (overlayByCard.get(card) === signature && card.querySelector(':scope > [data-veyro-overlay="true"]')) return;
    removeOverlay(card);
    overlayByCard.set(card, signature);
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
    card.setAttribute('data-veyro-status', status);

    const hostNode = document.createElement('div');
    hostNode.dataset.veyroOverlay = 'true';
    hostNode.style.cssText = 'position:absolute;inset:0;z-index:2147483000;pointer-events:none;';
    const shadow = hostNode.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `
      :host{all:initial}.veil{position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:var(--tint)}
      .veil.restricted{--tint:rgba(189,81,71,.12)}.veil.eligible{--tint:rgba(0,79,70,.07)}.veil.uncertain{--tint:rgba(0,79,70,.025)}
      .tag{position:absolute;top:7px;right:7px;display:flex;align-items:center;gap:7px;border:1px solid var(--border);border-radius:99px;padding:6px 9px;background:#ebd3a2;color:#004f46;font:650 11px/1.2 "Bricolage Grotesque","Manrope",system-ui,sans-serif;letter-spacing:.015em;box-shadow:0 2px 12px #0005;pointer-events:auto}
      .tag.restricted{--border:#bd5147;color:#bd5147}.tag.eligible{--border:#004f46;color:#004f46}.tag.uncertain{--border:#004f46;color:#004f46}
      .dot{width:7px;height:7px;border-radius:50%;background:currentColor}button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0}
      .details{display:none;position:absolute;top:38px;right:7px;width:min(330px,calc(100% - 14px));max-height:280px;overflow:auto;box-sizing:border-box;border:1px solid #004f46;border-radius:10px;padding:12px;background:#ebd3a2;color:#004f46;box-shadow:0 8px 24px rgba(0,79,70,.18);font:12px/1.55 "Bricolage Grotesque","Manrope",system-ui,sans-serif;pointer-events:auto}
      .details.open{display:block}.details strong{display:block;margin-bottom:7px;color:#004f46}.details p{margin:7px 0;color:rgba(0,79,70,.82)}.quote{margin-top:7px;padding:7px;border-left:2px solid #004f46;background:rgba(0,79,70,.07);color:#004f46;overflow-wrap:anywhere}.uncertain .quote{border-color:#004f46;background:rgba(0,79,70,.05);color:#004f46}.close{margin-top:9px;color:#004f46}
    `;
    const veil = document.createElement('div'); veil.className = `veil ${status}`;
    const tag = document.createElement('div'); tag.className = `tag ${status}`;
    const dot = document.createElement('span'); dot.className = 'dot';
    const label = document.createElement('span'); label.textContent = status === 'restricted' ? 'Rejected' : status[0].toUpperCase() + status.slice(1);
    const why = document.createElement('button'); why.type = 'button'; why.textContent = 'Why?';
    tag.append(dot, label, why);
    const details = document.createElement('div'); details.className = `details ${status === 'uncertain' ? 'uncertain' : ''}`;
    const heading = document.createElement('strong');
    heading.textContent = blacklisted ? 'Employer is on your blacklist' : status === 'restricted' ? 'Conflicts with your profile' : status === 'eligible' ? 'No direct conflict detected' : 'More information is needed';
    details.appendChild(heading);
    if (blacklisted) {
      const p = document.createElement('p'); p.textContent = `${listing.company} is on your local blacklist.`; details.appendChild(p);
    } else {
      const eligibilityTitle = document.createElement('strong'); eligibilityTitle.textContent = 'Eligibility'; details.appendChild(eligibilityTitle);
      const eligibilityFindings = report.eligibility.status === 'restricted' ? report.eligibility.blockers : report.eligibility.status === 'eligible' ? report.eligibility.supporting : report.eligibility.uncertainties;
      (eligibilityFindings || []).slice(0, 3).forEach((item) => { const p = document.createElement('p'); p.textContent = item.explanation; details.appendChild(p); });
      const resumeTitle = document.createElement('strong'); resumeTitle.textContent = 'Resume match'; details.appendChild(resumeTitle);
      const resume = report.resumeMatch;
      const resumeLines = resume?.enabled ? [resume.explanation] : ['Add a resume in Veyro settings to include skills and project matching.'];
      if (resume?.matchedSkills?.length) resumeLines.push(`Skills found: ${resume.matchedSkills.map((item) => `${item.name}${item.importance === 'required' ? ' · required' : item.importance === 'preferred' ? ' · preferred' : ''}`).join(', ')}.`);
      if (resume?.missingSkills?.length) resumeLines.push(`Not found in resume: ${resume.missingSkills.map((item) => item.name).join(', ')}. These are evidence gaps, not proof you lack the skills.`);
      (resume?.projectEvidence || []).forEach((project) => resumeLines.push(`Project evidence: ${project.description}`));
      (resume?.experienceEvidence || []).forEach((line) => resumeLines.push(`Experience evidence: ${line}`));
      (resume?.experienceNotes || []).forEach((note) => resumeLines.push(note));
      resumeLines.forEach((line) => { const p = document.createElement('p'); p.textContent = line; details.appendChild(p); });
    }
    (report.evidence || []).slice(0, 4).forEach((item) => { const q = document.createElement('div'); q.className = 'quote'; q.textContent = `“${item.matchedText || item.text}”`; details.appendChild(q); });
    const close = document.createElement('button'); close.className = 'close'; close.textContent = 'Close'; close.type = 'button'; details.appendChild(close);
    let closeTimer = null;
    const openDetails = () => { clearTimeout(closeTimer); details.classList.add('open'); };
    const scheduleDetailsClose = () => { clearTimeout(closeTimer); closeTimer = setTimeout(() => details.classList.remove('open'), 180); };
    why.addEventListener('mouseenter', openDetails);
    why.addEventListener('mouseleave', scheduleDetailsClose);
    why.addEventListener('focus', openDetails);
    why.addEventListener('blur', scheduleDetailsClose);
    details.addEventListener('mouseenter', openDetails);
    details.addEventListener('mouseleave', scheduleDetailsClose);
    close.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); details.classList.remove('open'); });
    shadow.append(style, veil, tag, details);
    card.appendChild(hostNode);
    decorated.add(card);
  }


const searchJobCache = new Map();
const searchPending = new Set();

function searchCardInfo(card) {
  const link = card.querySelector('a[href*="/jobs/"]');
  const href = link?.getAttribute('href') || '';

  const match = href.match(/\/jobs\/([^/]+)\/(\d+)/);
  if (!match) return null;

  const title = card.querySelector('h4[title]')?.textContent?.trim()
    || card.querySelector('h4')?.textContent?.trim()
    || '';

  const company = card.querySelector('p.body')?.textContent?.trim() || '';

  const tags = [...card.querySelectorAll('.tag-text')]
    .map(node => node.textContent.trim())
    .filter(Boolean);

  return {
    card,
    board: match[1],
    id: match[2],
    title,
    company,
    tags,
    location: tags.join(', '),
    url: new URL(href, location.origin).href
  };
}

const EVIDENCE_LABELS = {
  geographic_eligibility: 'Geographic eligibility',
  work_authorization: 'Work authorization',
  visa_sponsorship: 'Visa sponsorship',
  export_control: 'Export controls',
  timezone: 'Timezone',
  employment_arrangement: 'Work arrangement',
  engagement_type: 'Employment type',
  workplace_location: 'Workplace location',
  relocation: 'Relocation',
  office_attendance: 'Office attendance',
  staffing_signal: 'Recruitment quality',
  listing_age: 'Listing age'
};

function evidenceTone(item) {
  if (item.polarity === 'restricting') return 'negative';
  if (item.polarity === 'uncertain') return 'caution';
  return 'neutral';
}

function searchOverlay(card, report, listing, blacklisted) {
  const status = blacklisted ? 'restricted' : (report.assessment?.status || report.eligibility.status);
  card.querySelector(':scope > [data-veyro-search-overlay]')?.remove();

  const hostNode = document.createElement('div');
  hostNode.dataset.veyroSearchOverlay = 'true';
  hostNode.style.cssText = 'position:absolute;inset:0;z-index:2147483000;pointer-events:none;border-radius:inherit;';
  const shadow = hostNode.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host{all:initial}.tint{position:absolute;inset:0;border-radius:inherit;pointer-events:none}
    .restricted{background:rgba(189,81,71,.14);box-shadow:inset 0 0 0 2px #bd5147, inset 0 0 34px rgba(189,81,71,.10)}
    .uncertain{background:rgba(0,79,70,.025);box-shadow:inset 0 0 0 1px #004f46}
    .eligible{background:rgba(0,79,70,.065);box-shadow:inset 0 0 0 1px #004f46}
    .trigger{position:absolute;right:9px;bottom:9px;display:flex;align-items:center;gap:8px;pointer-events:auto;border:1px solid #5a554a;border-radius:7px;padding:6px 9px;background:#ebd3a2;color:#004f46;font:700 10px/1.2 "Bricolage Grotesque","Manrope",system-ui,sans-serif;letter-spacing:.035em;box-shadow:0 2px 8px #0005;cursor:pointer}
    .trigger.restricted{border-color:#bd5147;color:#bd5147}.trigger.uncertain{border-color:#004f46;color:#004f46}.trigger.eligible{border-color:#004f46;color:#004f46}
    .panel{display:none;position:fixed;z-index:2147483647;width:276px;max-width:calc(100vw - 20px);box-sizing:border-box;border:1px solid #004f46;border-radius:9px;padding:10px 12px;background:#ebd3a2;color:#004f46;box-shadow:0 8px 24px rgba(0,79,70,.18);font:12px/1.5 "Bricolage Grotesque","Manrope",system-ui,sans-serif;pointer-events:auto;overflow-wrap:anywhere}
    .panel.open{display:block}.heading{margin:0 0 6px;color:#004f46;font-weight:750;font-size:12px}
    .reasons{margin:0;padding-left:16px;color:#004f46}.reasons li{margin:4px 0}.reasons li:last-child{margin-bottom:0}.empty{margin:0;color:#004f46}
  `;

  const tint = document.createElement('div');
  tint.className = `tint ${status}`;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = `trigger ${status}`;
  trigger.textContent = `${status === 'restricted' ? 'REJECTED' : status.toUpperCase()} · WHY?`;
  trigger.setAttribute('aria-expanded', 'false');

  const panel = document.createElement('section');
  panel.className = 'panel';
  const heading = document.createElement('div');
  heading.className = 'heading';
  heading.textContent = blacklisted ? 'Employer is on your blacklist' : status === 'restricted' ? 'Conflicts with your profile' : status === 'eligible' ? 'Eligibility signals' : 'Why this is uncertain';
  panel.appendChild(heading);

  const addPanelSection = (title, lines) => {
    const label = document.createElement('div'); label.className = 'heading'; label.textContent = title; panel.appendChild(label);
    const list = document.createElement('ul'); list.className = 'reasons';
    for (const line of lines.filter(Boolean).slice(0, 5)) { const item = document.createElement('li'); item.textContent = line; list.appendChild(item); }
    if (list.childElementCount) panel.appendChild(list);
  };
  if (blacklisted) addPanelSection('Company filter', [`${listing.company} is on your local blacklist.`]);
  else {
    const eligibilityLines = report.eligibility.status === 'restricted' ? report.eligibility.blockers : report.eligibility.status === 'eligible' ? report.eligibility.supporting : report.eligibility.uncertainties;
    addPanelSection('Eligibility', (eligibilityLines || []).map((item) => item.explanation));
    const resume = report.resumeMatch;
    const resumeLines = resume?.enabled ? [resume.explanation] : ['Add a resume in Veyro settings to include skills and project matching.'];
    if (resume?.matchedSkills?.length) resumeLines.push(`Skills found: ${resume.matchedSkills.map((item) => `${item.name}${item.importance === 'required' ? ' · required' : item.importance === 'preferred' ? ' · preferred' : ''}`).join(', ')}.`);
    if (resume?.missingSkills?.length) resumeLines.push(`Not found in resume: ${resume.missingSkills.map((item) => `${item.name}${item.importance === 'required' ? ' · required' : item.importance === 'preferred' ? ' · preferred' : ''}`).join(', ')}. Missing evidence does not prove missing ability.`);
    (resume?.projectEvidence || []).forEach((project) => resumeLines.push(`Project evidence: ${project.description}`));
    (resume?.experienceEvidence || []).forEach((line) => resumeLines.push(`Experience evidence: ${line}`));
    (resume?.experienceNotes || []).forEach((note) => resumeLines.push(note));
    addPanelSection('Resume match', resumeLines);
  }

  let hoverCloseTimer = null;
  let cardRaiseTimer = null;
  const originalCardZIndex = card.style.zIndex;
  const raiseCard = () => {
    clearTimeout(cardRaiseTimer);
    if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
    card.style.zIndex = '2147483001';
    hostNode.style.zIndex = '2147483002';
  };
  const lowerCardSoon = () => {
    clearTimeout(cardRaiseTimer);
    cardRaiseTimer = setTimeout(() => {
      card.style.zIndex = originalCardZIndex;
      hostNode.style.zIndex = '2147483000';
    }, 260);
  };
  const keepOpen = () => { clearTimeout(hoverCloseTimer); raiseCard(); toggle(true); };
  const toggle = (open) => {
    panel.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(276, window.innerWidth - 20);
      const left = Math.max(10, Math.min(rect.right - width, window.innerWidth - width - 10));
      panel.style.left = `${left}px`;
      panel.style.top = '10px';

      // Measure the fully-rendered panel so its border always encloses all text.
      // Place it below the WHY button when possible, otherwise above it.
      const panelHeight = panel.getBoundingClientRect().height;
      const spaceBelow = window.innerHeight - rect.bottom - 17;
      const top = spaceBelow >= panelHeight
        ? rect.bottom + 7
        : Math.max(10, rect.top - panelHeight - 7);
      panel.style.top = `${top}px`;
    }
  };
  const scheduleClose = () => {
    clearTimeout(hoverCloseTimer);
    hoverCloseTimer = setTimeout(() => { toggle(false); lowerCardSoon(); }, 180);
  };
  trigger.addEventListener('mouseenter', keepOpen);
  trigger.addEventListener('mouseleave', scheduleClose);
  panel.addEventListener('mouseenter', keepOpen);
  panel.addEventListener('mouseleave', scheduleClose);
  trigger.addEventListener('focus', () => toggle(true));
  hostNode.addEventListener('focusout', (event) => { if (!hostNode.contains(event.relatedTarget)) toggle(false); });
  panel.addEventListener('click', (event) => event.stopPropagation());
  trigger.addEventListener('mouseenter', raiseCard);
  panel.addEventListener('mouseenter', raiseCard);
  trigger.addEventListener('focus', raiseCard);
  trigger.addEventListener('blur', lowerCardSoon);
  shadow.append(style, tint, trigger, panel);

  if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
  card.appendChild(hostNode);
  card.dataset.veyroStatus = status;
  card.title = blacklisted ? `${listing.company} is on your local blacklist.` : report.summary || '';
}

async function publishScanSummary(counts) {
  lastSummary = {
    origin: location.origin,
    hostname: location.hostname,
    url: location.href,
    title: document.title,
    ...counts,
    updatedAt: new Date().toISOString(),
    provider: integration.id[0].toUpperCase() + integration.id.slice(1)
  };
  await storage.setScanSummary(location.origin, lastSummary).catch(() => {});
  chrome.runtime.sendMessage({ type: 'VEYRO_SCAN_SUMMARY', summary: lastSummary }).catch(() => {});
}

async function scanSearchPage() {
  if (!searchPage || !configured || !profile || stopped) return;

  const cards = document.querySelectorAll('[data-provides="search-result"]');

  for (const card of cards) {
    if (!card.isConnected || card.dataset.veyroProcessed === 'true') continue;

    const info = searchCardInfo(card);
    if (!info) continue;

    const key = `${info.board}:${info.id}`;

    if (searchPending.has(key)) continue;
    searchPending.add(key);

    try {
      let job = searchJobCache.get(key);

      if (!job) {
        const response = await chrome.runtime.sendMessage({
          type: 'VEYRO_GREENHOUSE_JOB_DETAIL',
          board: info.board,
          id: info.id
        });

        if (!response?.ok || !response.job) {
          throw new Error(response?.error || 'Job description unavailable');
        }

        job = response.job;
        searchJobCache.set(key, job);
      }

      const description = htmlToText(job.content || '');

      const listing = {
        title: info.title || job.title,
        company: info.company || job.company_name,
        location: info.location,
        description: [
          description,
          info.tags.some((tag) => /^(remote|hybrid|onsite|on-site)$/i.test(tag))
            ? `Remote applicants may be based in ${info.tags.filter((tag) => !/^(remote|hybrid|onsite|on-site)$/i.test(tag) && !/^\+\d+ more$/i.test(tag)).join(', ')}.`
            : info.tags.join(' | ')
        ].filter(Boolean).join('\n'),
        url: info.url,
        source: 'Greenhouse Search'
      };

      const report = assessListing(listing);
      const companyKey = listing.company.trim().toLowerCase();

      const blacklisted = blacklist.some(
        name => name.trim().toLowerCase() === companyKey
      );

      searchOverlay(card, report, listing, blacklisted);

      card.dataset.veyroProcessed = 'true';

      await persist(listing, report, blacklisted);

    } catch (error) {
      console.warn('[Veyro] Could not analyze search result:', info.title, error);

      const retryCount = Number(card.dataset.veyroRetryCount || 0);
      if (retryCount < 1) {
        card.dataset.veyroRetryCount = String(retryCount + 1);
        setTimeout(scheduleScan, 1800);
      } else {
        searchOverlay(card, {
          eligibility: { status: 'uncertain', blockers: [], supporting: [], uncertainties: [] },
          evidence: [],
          summary: 'Veyro could not retrieve the full job description after retrying.'
        }, { company: info.company }, false);
        card.dataset.veyroProcessed = 'true';
      }
    } finally {
      searchPending.delete(key);
    }
  }

  // Search results use a separate Greenhouse API path from board pages.
  // Aggregate every currently decorated result after processing, including
  // cards processed on earlier observer passes, then publish the latest scan.
  const summaryCounts = { scanned: 0, eligible: 0, restricted: 0, uncertain: 0 };
  for (const card of cards) {
    if (!card.isConnected) continue;
    const status = card.dataset.veyroStatus;
    if (!['eligible', 'restricted', 'uncertain'].includes(status)) continue;
    summaryCounts.scanned += 1;
    summaryCounts[status] += 1;
  }
  if (summaryCounts.scanned > 0) await publishScanSummary(summaryCounts);
}


  async function persist(listing, report, blacklisted) {
    await storage.addHistory({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      fingerprint: report.fingerprint,
      title: listing.title,
      company: listing.company,
      location: listing.location,
      url: listing.url,
      status: blacklisted ? 'restricted' : (report.assessment?.status || report.eligibility.status),
      eligibilityStatus: report.eligibility.status,
      resumeMatchStatus: report.resumeMatch?.status || 'not_configured',
      explanation: blacklisted ? 'Employer is on your blacklist.' : report.summary,
      when: new Date().toISOString()
    });
  }

  async function scan() {
    if (stopped || !configured || !profile) return;
    const cards = collectCards();
    const counts = { scanned: 0, eligible: 0, restricted: 0, uncertain: 0 };
    for (const { id, card } of cards) {
      const job = jobsById.get(id);
      if (!job || !card?.isConnected) continue;
      const listing = listingFrom(job);
      const report = assessListing(listing);
      const companyKey = listing.company.trim().toLowerCase();
      const blacklisted = blacklist.some((name) => name.trim().toLowerCase() === companyKey);
      decorate(card, listing, report, blacklisted);
      const status = blacklisted ? 'restricted' : report.assessment.status;
      counts.scanned += 1;
      counts[status] += 1;
      if (!persistedFingerprints.has(report.fingerprint)) {
        persistedFingerprints.add(report.fingerprint);
        await persist(listing, report, blacklisted);
      }
    }
    await publishScanSummary(counts);
  }

  function scheduleScan() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (searchPage) {
        void scanSearchPage();
      } else {
        void scan();
      }
    }, 400);
  }

  async function loadBoard() {
    if (!boardToken) return;
    const response = await chrome.runtime.sendMessage({ type: 'VEYRO_ATS_JOBS', provider: integration.id, board: boardToken });
    if (!response?.ok) throw new Error(response?.error || `${integration.id} job data unavailable.`);
    const jobs = integration.id === 'greenhouse'
      ? (response.data?.jobs || [])
      : normalizeATSJobs(integration.id, response.data, boardToken, location.hostname);
    jobsById = new Map();
    for (const job of jobs) {
      jobsById.set(String(job.id), job);
      if (job.key) jobsById.set(String(job.key), job);
    }
    scheduleScan();
  }

  function cleanup() {
    stopped = true; observer?.disconnect(); clearTimeout(timer);
    chrome.storage.onChanged.removeListener(onStorageChange);
    decorated.forEach(removeOverlay);
    window[runningKey] = false;
  }
  function onStorageChange(changes, area) {
    if (area !== 'local') return;
    if (changes[STORAGE_KEYS.profile]) profile = changes[STORAGE_KEYS.profile].newValue || DEFAULT_PROFILE;
  if (changes[STORAGE_KEYS.resumeProfile]) resumeProfile = changes[STORAGE_KEYS.resumeProfile].newValue || null;
    if (changes[STORAGE_KEYS.profileConfigured]) configured = changes[STORAGE_KEYS.profileConfigured].newValue === true;
    if (changes[STORAGE_KEYS.companies]) blacklist = changes[STORAGE_KEYS.companies].newValue || [];
    if (changes[STORAGE_KEYS.profile] || changes[STORAGE_KEYS.profileConfigured] || changes[STORAGE_KEYS.companies] || changes[STORAGE_KEYS.resumeProfile]) {
      if (searchPage) {
        document.querySelectorAll('[data-provides="search-result"]').forEach((card) => {
          card.dataset.veyroProcessed = '';
          card.querySelector(':scope > [data-veyro-search-overlay]')?.remove();
          delete card.dataset.veyroStatus;
        });
      }
      scheduleScan();
    }
  }

 chrome.storage.onChanged.addListener(onStorageChange);

storage.initialize().then((state) => {
  profile = state.profile;
  resumeProfile = state.resumeProfile || null;
  configured = state.profileConfigured;
  blacklist = state.companies;

  if (!configured) return;

  if (!searchPage) {
    void loadBoard();
  }

  scheduleScan();

  observer = new MutationObserver(() => {
    scheduleScan();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

}).catch((error) => {
  console.warn(`[Veyro] ${integration.id} scan could not start:`, error);
});
})();
