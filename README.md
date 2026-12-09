# Job eligibility extension (working name: RoamCheck)

Chrome MV3 extension: React (JSX, no TypeScript) + Vite + CRXJS + Tailwind + Vitest.
All analysis runs locally. No backend, no paid APIs.

The product name is a placeholder. Change it in `src/shared/brand.js`; the manifest,
popup and storage prefix follow. (Changing `storagePrefix` orphans saved data, so
set it once before real users exist.)

## Commands

```
npm install
npm run build      # outputs dist/
npm test
npm run dev
```

Load `dist/` via chrome://extensions > Developer mode > Load unpacked.

## Layout

- `src/engine/`        pure-JS analysis engine, no React or chrome.* (Milestone 2)
- `src/storage/`       chrome.storage.local wrappers (Milestone 4)
- `src/components/`    reusable React components (Milestone 3)
- `src/popup/`         popup entry
- `src/integrations/`  per-site adapters, kept apart from the engine (Milestone 5)
- `src/background/`    service worker
- `tests/`             Vitest tests
