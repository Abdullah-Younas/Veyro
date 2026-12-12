
const API_ROOT = 'https://boards-api.greenhouse.io/v1/boards/';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'VEYRO_GREENHOUSE_JOBS') {
    const token = String(message.boardToken || '').trim();

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(token)) {
      sendResponse({ ok: false, error: 'Invalid Greenhouse board identifier.' });
      return false;
    }

    fetch(`${API_ROOT}${encodeURIComponent(token)}/jobs?content=true`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    })
      .then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(data => sendResponse({ ok: true, jobs: data.jobs || [] }))
      .catch(error => sendResponse({ ok: false, error: error.message }));

    return true;
  }

  if (message?.type === 'VEYRO_GREENHOUSE_JOB_DETAIL') {
    const board = String(message.board || '').trim();
    const id = String(message.id || '').trim();

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(board) || !/^\d{1,20}$/.test(id)) {
      sendResponse({ ok: false, error: 'Invalid job identifier.' });
      return false;
    }

    fetch(`${API_ROOT}${encodeURIComponent(board)}/jobs/${encodeURIComponent(id)}?content=true`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    })
      .then(async response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(job => sendResponse({ ok: true, job }))
      .catch(error => sendResponse({ ok: false, error: error.message }));

    return true;
  }

  return false;
});
