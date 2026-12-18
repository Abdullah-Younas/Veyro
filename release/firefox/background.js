const GREENHOUSE_API = 'https://boards-api.greenhouse.io/v1/boards/';

async function jsonRequest(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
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

  if (message?.type !== 'VEYRO_ATS_JOBS' || message?.provider !== 'greenhouse') return false;

  const board = String(message.board || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(board)) {
    sendResponse({ ok: false, error: 'Invalid Greenhouse board identifier.' });
    return false;
  }

  jsonRequest(`${GREENHOUSE_API}${encodeURIComponent(board)}/jobs?content=true`)
    .then(data => sendResponse({ ok: true, data }))
    .catch(error => sendResponse({ ok: false, error: error.message }));
  return true;
});
