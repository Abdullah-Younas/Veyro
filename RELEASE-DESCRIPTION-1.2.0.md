# Veyro 1.2.0

A free, local-first browser extension for screening public Greenhouse job listings against your candidate profile and optional resume.

## What's included

- Automatic Greenhouse job-board detection and listing analysis.
- Eligibility checks for location, work authorization, sponsorship, timezone and workplace requirements.
- Optional local PDF, DOCX and TXT resume parsing.
- Resume skill, project and experience evidence matching.
- One combined job-card status: Eligible, Uncertain or Rejected, with separate eligibility and resume explanations in WHY?.
- Local browser storage. Original resume files are not uploaded or retained.

## Integration scope

This release intentionally focuses exclusively on **Greenhouse**. Only Greenhouse career pages and its public job-board API are supported.

## Browser downloads

- **Chrome (recommended):** `veyro-chrome.zip`. Extract the archive, open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select the extracted folder. It remains installed across browser restarts.
- **Brave:** `veyro-brave.zip`. Extract the archive, open `brave://extensions`, enable Developer mode, choose Load unpacked, and select the extracted folder. It remains installed across browser restarts.
- **Firefox:** `veyro-firefox.zip`. Extract the archive, open `about:debugging#/runtime/this-firefox`, choose Load Temporary Add-on, and select `manifest.json`. Temporary add-ons are removed when Firefox restarts. Persistent installation requires a signed release distributed through an accepted Firefox channel.

## Limitations

- Scanned image-only PDFs are not supported.
- Resume matching is deterministic, not an AI hiring prediction.
- Veyro does not submit job applications or guarantee eligibility or employment.

Veyro is decision support, not a gatekeeper.
