# Changelog

## 1.0.0
- Consolidated the visual system to Ivory Buff and Dusky Green, with muted red reserved for restricted results.
- Preserved the existing system font stack; no external font assets or requests.
- Updated extension and package versions to 1.0.0.

# Changelog

## 0.7.0

- Added expandable evidence panels to Greenhouse global job search cards.
- Grouped matched listing evidence by geography, work authorization, visa sponsorship, export controls, timezone, work arrangement, employment type, workplace, relocation, office attendance, and listing quality.
- Displayed source sentences, matched phrases, and rule explanations in the panel.
- Added export-control evidence detection. Export-control wording alone is not treated as proof that a candidate is legally ineligible; it creates a human-review uncertainty. Geographic restrictions remain independently enforceable.
- Kept mandatory timezone overlap unresolved until it can be compared against the candidate's working hours.
- Detected office attendance wording such as "work from that office 3 days per week".
- Re-evaluated Greenhouse search cards when the local profile or blacklist changes.
- Retried a failed Greenhouse job-detail request once before showing an uncertain result.


## 0.8.1
- Apply the Ivory Buff and Dusky Green visual palette across the popup, profile settings, and Greenhouse overlays.
- Establish Bricolage Grotesque as the display typeface with Manrope and system fallbacks.
- Refine the interface with editorial typography, quieter borders, and restrained panel geometry.
- Preserve distinct red restricted and amber uncertain states.

## 1.2.0
- Added optional local PDF, DOCX and TXT resume parsing.
- Added deterministic resume-to-job skill matching with project and experience evidence.
- Combined eligibility and resume relevance into one card status while retaining separate internal assessments and WHY? explanations.
- Missing preferred skills no longer lower the match assessment; weak resume evidence leads to Uncertain rather than automatic rejection.
- Kept confirmed eligibility blockers authoritative over resume relevance.
- Moved resume file selection to the persistent Options page so the browser popup does not close during native file selection.
- Published separate Chrome, Brave and Firefox release packages. Chrome is the recommended installation; Brave supports the same persistent unpacked workflow, while Firefox's temporary add-on must be reloaded after a browser restart.
