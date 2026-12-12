// Background service worker. Intentionally minimal: no network calls, no
// scraping, no hidden tabs. It only seeds defaults on first install.
import { storageKey } from '../shared/brand.js';

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== 'install') return;
  const key = storageKey('schemaVersion');
  const existing = await chrome.storage.local.get(key);
  if (existing[key] === undefined) {
    await chrome.storage.local.set({ [key]: 1 });
  }
});
