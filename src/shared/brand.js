// Single source of truth for the product name. The name is a placeholder:
// change it here (and nowhere else) and the manifest, popup and storage
// namespace all follow.
export const BRAND = {
  name: 'RoamCheck',
  tagline: 'Job eligibility and listing quality, checked locally.',
  // Prefix for chrome.storage.local keys. Changing this orphans existing data,
  // so keep it stable once real users exist.
  storagePrefix: 'jec',
};

export const storageKey = (key) => `${BRAND.storagePrefix}:${key}`;
