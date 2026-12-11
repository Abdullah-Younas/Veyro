// MV3 service worker entry point.
// Keep this file free of page scraping. Site-specific integrations will be
// introduced as explicit, permission-scoped adapters in a later milestone.
chrome.runtime.onInstalled.addListener(() => {
  // Storage defaults are initialized by the storage module when the UI starts.
});
