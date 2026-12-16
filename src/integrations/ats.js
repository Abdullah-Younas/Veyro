/** Public job-board adapters. These endpoints expose published listings only. */
export const ATS_PROVIDERS = Object.freeze({
  greenhouse: { label: 'Greenhouse', hosts: ['boards.greenhouse.io', 'job-boards.greenhouse.io', 'job-boards.eu.greenhouse.io', 'my.greenhouse.io'] },
  lever: { label: 'Lever', hosts: ['jobs.lever.co', 'jobs.eu.lever.co'] },
  ashby: { label: 'Ashby', hosts: ['jobs.ashbyhq.com'] },
  workable: { label: 'Workable', hosts: ['apply.workable.com'] }
});

export function detectATS(urlLike) {
  const url = urlLike instanceof URL ? urlLike : new URL(urlLike);
  const host = url.hostname.toLowerCase();
  for (const [id, provider] of Object.entries(ATS_PROVIDERS)) {
    if (provider.hosts.includes(host)) {
      const board = url.pathname.split('/').filter(Boolean)[0] || '';
      if (id === 'greenhouse' && host === 'my.greenhouse.io') {
        return url.pathname.startsWith('/jobs/search') ? { id, board: '', searchPage: true } : null;
      }
      return /^[a-zA-Z0-9_-]{1,120}$/.test(board) ? { id, board, searchPage: false } : null;
    }
  }
  // Workable also supports company-specific subdomains.
  if (host.endsWith('.workable.com') && host !== 'www.workable.com') {
    const board = host.slice(0, -'.workable.com'.length);
    return /^[a-z0-9-]{1,100}$/i.test(board) ? { id: 'workable', board, searchPage: false } : null;
  }
  return null;
}

export function normalizeATSJobs(provider, payload, board, origin = '') {
  const rows = provider === 'greenhouse' ? (payload?.jobs || [])
    : provider === 'lever' ? (Array.isArray(payload) ? payload : payload?.data || [])
    : provider === 'ashby' ? (payload?.jobs || [])
    : (payload?.jobs || payload?.results || (Array.isArray(payload) ? payload : []));

  return rows.map((job) => {
    let id = '', title = '', company = board, location = '', description = '', url = '', postedAt = null;
    if (provider === 'greenhouse') {
      id = String(job.id ?? ''); title = job.title || ''; company = job.company_name || board;
      location = job.location?.name || (job.offices || []).map(x => x.name).filter(Boolean).join(', ');
      description = job.content || ''; url = job.absolute_url || '';
      postedAt = job.updated_at || job.created_at || null;
    } else if (provider === 'lever') {
      id = String(job.id || ''); title = job.text || ''; company = board;
      location = job.categories?.location || job.categories?.allLocations || '';
      description = job.descriptionPlain || job.description || '';
      url = job.hostedUrl || job.applyUrl || `https://${origin.includes('eu.') ? 'jobs.eu.lever.co' : 'jobs.lever.co'}/${board}/${id}`;
      postedAt = job.createdAt && Number.isFinite(Number(job.createdAt)) ? new Date(Number(job.createdAt)).toISOString() : null;
    } else if (provider === 'ashby') {
      url = job.jobUrl || job.applyUrl || '';
      id = String(job.id || url.split('/').filter(Boolean).at(-1) || '');
      title = job.title || ''; company = board;
      location = [job.location, ...(job.secondaryLocations || []).map(x => x.location)].filter(Boolean).join(', ');
      description = job.descriptionPlain || job.descriptionHtml || job.description || '';
      postedAt = job.publishedAt || null;
    } else {
      id = String(job.shortcode || job.short_code || job.id || '');
      title = job.title || ''; company = typeof job.company === 'string' ? job.company : job.company?.name || job.company_name || board;
      location = typeof job.location === 'string' ? job.location : [job.location?.city, job.location?.region, job.location?.country].filter(Boolean).join(', ') || (Array.isArray(job.locations) ? job.locations.map(x => [x.city, x.region, x.country_name].filter(Boolean).join(', ')).filter(Boolean).join('; ') : '');
      description = job.description || job.description_text || job.descriptionPlain || job.description_html || ''; 
      url = job.url || job.application_url || (id ? `https://apply.workable.com/${board}/j/${id}/` : '');
      postedAt = job.created_at || job.published_at || null;
    }
    const plain = String(description).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    let key = id;
    try { if (url) key = new URL(url, `https://${origin}`).pathname.split('/').filter(Boolean).at(-1) || id; } catch {}
    return { id, key: String(key), title, company, location, description: plain, url, postedAt, source: provider };
  }).filter(job => job.title && (job.id || job.key));
}
