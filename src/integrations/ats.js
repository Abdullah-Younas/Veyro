/** Greenhouse public job-board detection. */
export const ATS_PROVIDERS = Object.freeze({
  greenhouse: {
    label: 'Greenhouse',
    hosts: ['boards.greenhouse.io', 'job-boards.greenhouse.io', 'job-boards.eu.greenhouse.io', 'my.greenhouse.io']
  }
});

export function detectATS(urlLike) {
  const url = urlLike instanceof URL ? urlLike : new URL(urlLike);
  const host = url.hostname.toLowerCase();
  if (!ATS_PROVIDERS.greenhouse.hosts.includes(host)) return null;

  if (host === 'my.greenhouse.io') {
    return url.pathname.startsWith('/jobs/search')
      ? { id: 'greenhouse', board: '', searchPage: true }
      : null;
  }

  const board = url.pathname.split('/').filter(Boolean)[0] || '';
  return /^[a-zA-Z0-9_-]{1,120}$/.test(board)
    ? { id: 'greenhouse', board, searchPage: false }
    : null;
}
