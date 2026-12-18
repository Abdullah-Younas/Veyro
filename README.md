# Veyro

**A free, local-first browser extension that screens Greenhouse job listings against your candidate profile.**

Veyro checks supported Greenhouse career pages automatically, evaluates job requirements against your saved profile and optional resume, and labels listings **Eligible**, **Rejected**, or **Uncertain** with concise explanations. Eligibility and resume relevance are combined into one card status while WHY? keeps both explanations separate. Veyro helps you decide which opportunities deserve a closer look. It does not apply for jobs or guarantee hiring or work authorization.

## Download Veyro

Choose the ZIP for your browser from the [latest GitHub Release](../../releases/latest). Each browser ZIP contains the built extension files for that browser.

| Browser | Release asset | Install |
| --- | --- | --- |
| **Chrome (recommended)** | `veyro-chrome.zip` | Extract it, open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the extracted folder. The extension remains installed across browser restarts. |
| Brave | `veyro-brave.zip` | Extract it, open `brave://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the extracted folder. The extension remains installed across browser restarts. |
| Firefox | `veyro-firefox.zip` | Extract it, open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, and choose `manifest.json`. Temporary add-ons are removed when Firefox restarts. Persistent installation requires a signed release distributed through an accepted Firefox channel. |

The latest release should include these exact assets: `veyro-chrome.zip`, `veyro-brave.zip`, and `veyro-firefox.zip`. The source archive is not an installable extension package.

## What Veyro does

- Detects supported Greenhouse career pages automatically.
- Retrieves published Greenhouse job listings and descriptions through the public Greenhouse Job Board API.
- Evaluates location, work authorization, sponsorship, timezone, workplace and employment-type signals against your local candidate profile.
- Optionally parses a PDF, DOCX or TXT resume locally and compares listed skills and project evidence with each job.
- Combines eligibility and resume relevance into one compact job-card status; WHY? keeps the two explanations separate. Missing resume keywords are treated as evidence gaps, not proof of inability. Preferred skills do not lower the match assessment, and missing stated skills lead to review rather than automatic rejection.
- Adds an on-page status and short explanation to detected Greenhouse job cards.
- Keeps scan summaries, history, profile preferences and blacklist entries in browser extension storage.
- Provides profile editing, data export and personal-data clearing controls.
- Works without a Veyro account, signup, subscription or Veyro-hosted backend.

## Supported job boards

| Platform | Supported career-page patterns | Data source |
| --- | --- | --- |
| Greenhouse | `boards.greenhouse.io`, `job-boards.greenhouse.io`, `job-boards.eu.greenhouse.io`, selected `my.greenhouse.io` search page | Public Greenhouse Job Board API |

Veyro identifies an employer's Greenhouse board from its career-page URL. The public interface returns listings for an individual employer board; it is not a global job-search API. Coverage depends on the employer's Greenhouse configuration, public listing availability and page markup. Custom career sites may not be detectable even when an employer uses Greenhouse.

Other job platforms are not integrated in this release. Veyro does not scrape LinkedIn or bypass login, access controls or anti-automation measures.

## Browser support

- **Chrome (recommended):** Chromium Manifest V3 build using a service worker. Load the unpacked package once; it remains installed across browser restarts.
- **Brave:** Chromium-compatible Manifest V3 build. Load the unpacked package once; it remains installed across browser restarts.
- **Firefox:** Separate build using Firefox's background-script configuration and a bundled classic content script. The provided developer installation is temporary and must be loaded again after Firefox restarts. A persistent Firefox release requires signing and distribution through an accepted channel.

Safari is not supported. Browser behavior can vary by version; consult release notes for known limitations.

## Privacy at a glance

- Candidate profile, parsed resume profile, preferences, scan summaries, scan history and blacklist entries are stored locally in browser extension storage. The original resume file is parsed in memory and is not retained.
- Veyro does not operate an account service or Veyro-hosted database.
- Veyro requests publicly available Greenhouse job information. Your candidate profile is not intentionally included in those requests.
- Greenhouse and network intermediaries may receive ordinary connection metadata such as your IP address and request metadata.
- The extension does not include Veyro-operated analytics, advertising, tracking pixels or third-party analytics SDKs.

Read the full [Privacy Policy](PRIVACY.md) before use.

## Permissions

- `storage`: stores your profile, parsed resume profile, preferences, scan summary, history and blacklist locally.
- `activeTab`: supports browser access to the active tab where granted by the browser.
- Host access is limited to the public Greenhouse API host: `boards-api.greenhouse.io`.
- Content scripts run only on the Greenhouse career-page host patterns listed in the browser manifest.

Veyro does not request unrestricted access to every website. Review the generated `manifest.json` in each release ZIP to see the exact permissions for that build.

## Eligibility results and limitations

Veyro uses deterministic text-based rules. Job descriptions can be incomplete, ambiguous, outdated or inconsistent. **Eligible** means the available text did not reveal a direct conflict under the current rules. It is not a legal determination, immigration assessment, work-authorisation decision, promise of sponsorship or guarantee of employment. **Rejected** indicates a confirmed conflict with the saved eligibility profile or a company blacklist entry. A weak resume match alone never rejects a candidate. **Uncertain** means the available evidence is insufficient or ambiguous.

Always verify important requirements with the employer and, where appropriate, a qualified professional. Veyro does not submit applications, fill application forms, make hiring decisions, or access private employer systems.

## Build from source

Requirements: Node.js 20 or newer, npm, and the system `zip` utility.

```bash
npm ci
npm test
npm run build
```

The build creates browser-specific folders and ZIP archives under `release/`:

```text
release/
  chrome/
  brave/
  firefox/
  veyro-chrome.zip
  veyro-brave.zip
  veyro-firefox.zip
```

To package an existing `dist/` build without rebuilding:

```bash
npm run package:browsers
```

## Legal and project policies

This repository currently has no software license file. Public visibility does not by itself grant permission to reuse, modify, redistribute or sell the source code. Do not assume the project is open source until a license is added.

- [Privacy Policy](PRIVACY.md)
- [Terms of Use](TERMS.md)
- [Security Policy](SECURITY.md)

Veyro is an independent project and is not affiliated with, endorsed by or sponsored by Greenhouse Software, Inc., Google, Brave Software, Mozilla or any employer whose listings may appear. Greenhouse is named only to identify the supported job-board service.

These project policy documents are informational templates, not legal advice or a substitute for jurisdiction-specific legal review.

## Project status

Veyro currently focuses exclusively on public Greenhouse career boards. Resume parsing and resume-to-job matching are included. Application submission and LinkedIn integration are not included.
