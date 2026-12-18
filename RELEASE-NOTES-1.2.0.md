# Veyro 1.2.0 - Greenhouse-only focus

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
- Resume extraction and assessment smoke tests passed in the development environment.
- Full Vitest suite and production browser builds could not be run in this environment because npm dependency installation could not complete. Run `npm ci`, `npm test` and `npm run build` locally before publishing this release.


## Greenhouse-only scope
- Greenhouse is the sole supported ATS integration.
- Removed the other ATS adapters, API endpoints, permissions and career-page matches.
- Reduced requested host access to `boards-api.greenhouse.io` and the supported Greenhouse career-page domains.
- Chrome is the recommended browser. Brave and Firefox builds remain available.
- Firefox developer installation remains temporary and must be reloaded after restarting Firefox; persistent distribution requires a signed release.
