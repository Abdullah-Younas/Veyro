# Veyro 1.2.0 — Local resume matching

Veyro 1.2.0 adds optional on-device resume parsing and resume-to-job matching across supported Greenhouse, Lever, Ashby and Workable career pages.

## What's new

- Import a PDF, DOCX or TXT resume locally.
- Detect skills, projects and experience evidence and compare them with job requirements.
- Keep eligibility and resume relevance as separate internal assessments, with one combined status on each job card.
- Use the WHY? explanation to review eligibility and resume evidence separately.
- Keep confirmed eligibility restrictions authoritative. A weak resume match or missing preferred skill does not automatically reject a listing.
- Upload resumes from the persistent Veyro settings page. The popup directs users there so the browser's native file picker does not close the upload interface.
- Keep the original resume file on-device only for parsing; Veyro stores the extracted profile locally and does not upload the document to a Veyro server.

## Browser downloads

This release includes all three browser packages:

- **Chrome — recommended:** `veyro-chrome.zip`. Extract the archive, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the extracted folder. The extension remains installed after Chrome restarts as long as the folder stays in place.
- **Brave:** `veyro-brave.zip`. Extract the archive, open `brave://extensions`, enable Developer mode, choose **Load unpacked**, and select the extracted folder. The extension remains installed after Brave restarts as long as the folder stays in place.
- **Firefox — temporary add-on:** `veyro-firefox.zip`. Extract the archive, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the extracted `manifest.json`. Firefox removes temporary add-ons when it restarts, so Veyro must be loaded again after each restart. A persistent Firefox release requires Mozilla signing and is not included here.

**Recommendation:** Use Chrome for the simplest persistent installation. Brave is also suitable if you prefer it. Use the current Firefox package for temporary testing unless and until a signed Firefox distribution is published.

## Limitations

- Matching is deterministic text analysis, not an AI judgment of a candidate's ability.
- Scanned image-only PDFs are not OCR'd. Some complex PDF encodings may not extract completely.
- Veyro does not submit applications, guarantee eligibility or predict hiring outcomes.
- Browser packages are manually installed and do not receive automatic browser-store updates.

## Verification

- Automated test suite: 89 tests passed.
- Production builds completed for all three browser packages.
- `npm audit`: zero vulnerabilities.

See [README.md](README.md) for installation details, [PRIVACY.md](PRIVACY.md) for data handling, and [TERMS.md](TERMS.md) for use limitations.
