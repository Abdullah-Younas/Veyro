# Veyro 1.2.0 - Local resume matching

## Browser packages and installation

Three browser-specific ZIP packages are provided:

- **Chrome (`veyro-chrome.zip`, recommended):** Load the extracted folder from `chrome://extensions` with Developer mode enabled. The unpacked extension remains installed after Chrome restarts, provided the folder stays in place.
- **Brave (`veyro-brave.zip`):** Load the extracted folder from `brave://extensions` with Developer mode enabled. The unpacked extension remains installed after Brave restarts, provided the folder stays in place.
- **Firefox (`veyro-firefox.zip`):** Load `manifest.json` through `about:debugging#/runtime/this-firefox` using **Load Temporary Add-on**. Firefox removes temporary add-ons on restart, so it must be loaded again. Persistent Firefox distribution requires a Mozilla-signed package; this release does not include one.

Chrome is the recommended browser for the simplest persistent installation. These packages are manually installed builds and do not update automatically through a browser store.

## Added
- Optional PDF, DOCX and plain-text resume import from profile settings.
- Local document text extraction and structured resume-profile storage. The original document is not retained or uploaded.
- Resume skill detection across programming languages, frameworks, systems, graphics, AI/ML, cloud and infrastructure technologies.
- Job-to-resume matching with separate required, preferred and generally mentioned skill signals.
- Project and experience evidence surfaced in the existing WHY? panel.
- A single combined job-card status: Eligible, Uncertain or Rejected.
- Internal eligibility and resume-match assessments remain separate so the WHY? explanation can show both.
- Re-evaluation of current ATS listings when the saved resume changes or is removed.

## Assessment rules
- Confirmed eligibility blockers take priority and produce Rejected.
- Unconfirmed eligibility remains Uncertain even when the resume looks relevant.
- A strong resume match cannot override a confirmed eligibility restriction.
- Missing preferred skills do not reduce the resume match score.
- Missing skills or unclear experience lead to Uncertain when the evidence is weak; they do not independently produce Rejected.
- Independent projects and practical work are included as evidence. Project work is not misrepresented as professional years of employment.
- No resume means Veyro falls back to its existing eligibility-only assessment.

## Privacy and limitations
- Resume parsing and matching run locally in the browser.
- Only a structured profile containing detected skills, short project/experience excerpts, stated experience years, filename and parsing metadata is stored.
- Scanned image-only PDFs are not OCR'd. PDF extraction is text-based and some complex font encodings may not extract completely.
- Matching is deterministic and based on recognized terms and nearby wording. It is not an AI assessment of a person's full ability and should be reviewed using WHY?.

## Verification status
- Full automated test suite: 89 tests passed.
- Production browser build completed successfully for Chrome, Brave and Firefox.
- `npm audit` reported zero vulnerabilities after the dependency updates.
- The resume upload flow uses the persistent Options page rather than the transient browser popup. Verify the native file picker and successful resume save manually in each target browser before publishing.
