# Veyro

Veyro is a privacy-first Chrome Extension that helps international job seekers evaluate job listings against their location, work authorization, mobility and employment preferences.

## Technology

- React + JavaScript (JSX), no TypeScript
- Vite + CRXJS
- Chrome Extension Manifest V3
- Tailwind CSS
- Vitest
- `chrome.storage.local` is planned for Milestone 4; Milestone 3 profile, history and blacklist state is session-only
- No backend, paid APIs or AI services

## Development

```bash
npm install
npm run dev
npm test
npm run build
```

Load the generated `dist/` directory in Chrome at `chrome://extensions` with Developer mode enabled.

## Current implementation

### Milestone 1 — Foundation
- Vite, CRXJS, React and Manifest V3 configuration
- Popup and options entry points
- Vitest configuration

### Milestone 2 — Analysis engine
- Deterministic JavaScript analysis modules
- Employment arrangement and engagement classification
- Geographic scope and country restrictions
- Visa sponsorship and existing work authorization
- Timezone requirements
- Workplace location, relocation and office attendance
- Staffing agency signals, listing age and duplicate fingerprints
- Evidence confidence, exact matched phrases and uncertainty handling

### Milestone 3 — React interface
- Job listing analyzer with title, company, location and description fields
- Eligibility result view with status, conflicts, positive signals and unresolved items
- Exact evidence viewer with confidence and source sentence
- Candidate profile editor for residence, work authorization, timezone, mobility and sponsorship preferences
- Session history and company blacklist screens
- Local-only privacy messaging

**Milestone 3 limitation:** Profile, history and blacklist state currently live in React memory and reset when the popup closes or the extension page reloads. Persistent `chrome.storage.local` integration is Milestone 4. Website integrations are not implemented yet.

## Privacy

The current analyzer runs locally in the extension. It does not send job descriptions or browsing activity to an external service. Analysis is deterministic and rule-based, not legal or immigration advice.
