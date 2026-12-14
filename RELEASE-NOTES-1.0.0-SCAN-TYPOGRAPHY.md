# Veyro 1.0.0 scan summary and typography update

## Scan summary
- Greenhouse search-results pages now publish a scan summary to `chrome.storage.local` after processing visible job cards.
- The summary aggregates all currently decorated cards, including cards processed on earlier mutation-observer passes.
- Eligible, restricted, and uncertain counts are recalculated from each card's current Veyro status.
- Board-page scans use the same summary publisher.
- The popup now distinguishes a completed scan with zero results from a scan that has never run, and displays the latest scan time whenever a summary exists.

## Readability and branding
- Increased type sizes across dashboard, navigation, profile, scan metrics, history, company filters, analyzer results, forms, and supporting text.
- Increased contrast for explanatory and profile text on the ivory background.
- Enlarged the main and integration headings and reduced excessive tracking on small uppercase labels.
- Changed the header wordmark to `Veyro` with a capital V.
- Preserved the existing ivory buff, dusky green, and restriction red palette and the existing popup sizing/scroll structure.

## Verification
- `node --check src/content/index.js` passed.
- CSS parsed with `tinycss2` with zero parse errors.
- A production Vite build and automated Vitest run were not completed because `npm ci` timed out before dependencies were installed. Load the built extension in Chrome and verify repeated Greenhouse scans before calling the release fully tested.
