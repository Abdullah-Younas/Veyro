# Veyro 1.0.0

**A free, local-first job eligibility checker for Greenhouse-hosted career sites.**

Veyro is a Chrome Manifest V3 extension MVP. After installation, the user completes a one-time candidate profile. From then on, opening a supported Greenhouse job board automatically loads its public job-board listings, evaluates the available job information against that profile, and adds an eligibility overlay to detected listings. There is no account, signup, Veyro backend, subscription, manual job paste, or per-site activation.

## MVP scope

- Greenhouse hosted boards: `boards.greenhouse.io`, `job-boards.greenhouse.io`, and `job-boards.eu.greenhouse.io`.
- Public Greenhouse Job Board API: `GET https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true`.
- Automatic DOM detection and overlays for job cards and job detail pages.
- Three outcomes: **Eligible**, **Restricted**, and **Uncertain**, with concise explanations surfaced on each listing.
- Evidence details in the overlay, including matched listing text and rule explanations.
- One-time profile setup, local scan history, duplicate fingerprints, and company blacklist.
- Candidate profile and scan history stored in `chrome.storage.local`.
- No job application submission, form automation, login access, or account actions.

## Install for local testing

1. Install Node.js 20 or newer.
2. Run `npm ci`.
3. Run `npm test`.
4. Run `npm run build`.
5. In Chrome, open `chrome://extensions`.
6. Enable **Developer mode**, choose **Load unpacked**, and select the generated `dist/` directory.
7. Open the Veyro extension popup and complete the one-time profile setup.
8. Open a Greenhouse-hosted career page. Listings should be scanned automatically.

## Privacy and permissions

The extension requests the `storage` permission and host access only to `boards-api.greenhouse.io` for the public Greenhouse job feed. Its content script runs only on the three Greenhouse-hosted board domains listed above. Candidate profile data, scan results, and blacklist entries remain in local Chrome storage. The background worker fetches public job-board data from Greenhouse; it does not transmit candidate data or browsing history.

## Important limitations

- This MVP supports Greenhouse-hosted boards only. It does not integrate with LinkedIn, Indeed, Lever, Ashby, Workable, or custom career sites.
- Greenhouse board tokens and public API availability are required. A board may be unavailable, private, or configured differently.
- The overlay depends on Greenhouse page markup and may need selector updates as the site changes.
- Eligibility is a deterministic text-based screening aid, not legal, immigration, or hiring advice. An **Eligible** result means no direct conflict was detected by the available rules, not that the employer will hire or sponsor the candidate.
- Timezone overlap and nuanced sponsorship language can remain uncertain and require human verification.
- Browser extension access and behavior are subject to Chrome policies and Greenhouse site changes.

## Development

- React + Vite + CRXJS
- Manifest V3
- Deterministic JavaScript analysis engine
- Vitest

```bash
npm ci
npm test
npm run build
```


## Build locally

```bash
npm ci
npm run build
```

Then open `chrome://extensions`, enable Developer mode, and load the generated `dist/` directory as an unpacked extension. After changing source code, rebuild and click Reload on the extension before refreshing Greenhouse.

## Greenhouse evidence panels (0.7.0)

On `my.greenhouse.io/jobs/search`, click the Veyro status label on a job card to expand its eligibility explanation and grouped source evidence. Export-control wording is surfaced for manual review and is not, by itself, treated as proof of ineligibility.


## 1.0.0 visual release

- Consolidated the interface around Ivory Buff (`#EBD3A2`) and Dusky Green (`#004F46`).
- Reserved muted red (`#BD5147`) for restricted outcomes only.
- Kept the existing system font stack. No font downloads, remote font requests, or added runtime dependencies.
