# Veyro analysis engine

The analysis engine accepts a normalized job listing and the user's locally stored candidate profile. It returns eligibility status, explanations, evidence and a fingerprint used for local history and duplicate handling.

## Supported ATS adapters

Provider-specific network and URL handling lives in `src/integrations/ats.js` and `src/background.js`. The adapters normalize public job-board records into the same listing shape before they reach the engine:

- Greenhouse: public Job Board API.
- Lever: public Postings API (`/v0/postings/{site}?mode=json`).
- Ashby: public Job Postings API (`/posting-api/job-board/{board}`).
- Workable: public account jobs endpoint (`/api/accounts/{subdomain}?details=true`).

The engine itself should remain provider-agnostic. Add new ATS support by implementing detection, retrieval and normalization in the integration layer, not by duplicating eligibility rules.

## Result categories

- `eligible`: no direct conflict was found in the available listing text.
- `restricted`: one or more explicit conflicts were detected.
- `uncertain`: available information is insufficient or ambiguous.

These are informational signals, not legal, immigration, employment or hiring determinations. Missing information must not be treated as proof of eligibility.

## Tests

Run `npm test` from the repository root. Adapter tests cover provider detection and normalized listing fields; engine tests cover classification rules and evidence.
