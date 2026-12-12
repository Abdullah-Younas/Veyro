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
