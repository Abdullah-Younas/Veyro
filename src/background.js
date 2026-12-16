const GREENHOUSE_API = 'https://boards-api.greenhouse.io/v1/boards/';

async function jsonRequest(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'VEYRO_GREENHOUSE_JOB_DETAIL') {
    const board = String(message.board || '').trim();
    const id = String(message.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(board) || !/^\d{1,20}$/.test(id)) {
      sendResponse({ ok: false, error: 'Invalid Greenhouse job identifier.' });
      return false;
    }
    jsonRequest(`${GREENHOUSE_API}${encodeURIComponent(board)}/jobs/${encodeURIComponent(id)}?content=true`)
      .then(job => sendResponse({ ok: true, job }))
      .catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  if (message?.type === 'VEYRO_ATS_JOBS') {
    const provider = String(message.provider || '');
    const board = String(message.board || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(board)) {
      sendResponse({ ok: false, error: 'Invalid job-board identifier.' });
      return false;
    }
    let url;
    if (provider === 'greenhouse') url = `${GREENHOUSE_API}${encodeURIComponent(board)}/jobs?content=true`;
    else if (provider === 'lever') {
      const eu = sender?.tab?.url && new URL(sender.tab.url).hostname === 'jobs.eu.lever.co';
      url = `https://${eu ? 'api.eu.lever.co' : 'api.lever.co'}/v0/postings/${encodeURIComponent(board)}?mode=json`;
    } else if (provider === 'ashby') url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=false`;
    else if (provider === 'workable') url = `https://www.workable.com/api/accounts/${encodeURIComponent(board)}?details=true`;
    else {
      sendResponse({ ok: false, error: 'Unsupported job-board provider.' });
      return false;
    }
    jsonRequest(url).then(data => sendResponse({ ok: true, data })).catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }
  return false;
});
