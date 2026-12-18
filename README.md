# Veyro

**A free, local-first browser extension that screens public job listings against your candidate profile.**

Veyro checks supported employer career pages in the background, evaluates job requirements against your saved profile and optional resume, and labels listings **Eligible**, **Rejected**, or **Uncertain** with concise explanations. It combines eligibility and resume relevance into one card status while keeping both explanations separate in WHY?. It is designed to help you decide which opportunities deserve a closer look. It does not apply for jobs or guarantee hiring or work authorization.

## Download Veyro

**Chrome is the recommended browser.** Its unpacked-extension installation remains in the browser after you close and reopen it, so you do not have to load Veyro again every time Chrome restarts. Brave offers the same persistent unpacked-install workflow.

Download the ZIP for your browser from the [latest GitHub Release](../../releases/latest). Each ZIP contains the built extension files for that browser.

| Browser | Release asset | Installation |
| --- | --- | --- |
| **Chrome (recommended)** | `veyro-chrome.zip` | Extract the ZIP to a folder you will keep. Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the extracted folder containing `manifest.json`. Veyro stays installed after browser restarts as long as you keep that folder in place. |
| **Brave** | `veyro-brave.zip` | Extract the ZIP to a folder you will keep. Open `brave://extensions`, enable **Developer mode**, select **Load unpacked**, and choose the extracted folder containing `manifest.json`. Veyro stays installed after browser restarts as long as you keep that folder in place. |
| **Firefox (temporary installation)** | `veyro-firefox.zip` | Extract the ZIP, open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, and choose the `manifest.json` inside the extracted folder. Firefox removes temporary add-ons when it restarts, so you must load Veyro again after each restart. |

### Which browser should I use?

Choose **Chrome** for the recommended experience. Choose **Brave** if it is your preferred Chromium-based browser. Choose **Firefox** for testing or temporary use. The Firefox ZIP in this release is not a permanently installed Firefox add-on; persistent Firefox distribution requires a Mozilla-signed package.

Keep the extracted Chrome or Brave folder where it is. Moving or deleting it can prevent the browser from loading the extension. These are manually installed builds, not automatic store installations; update Veyro by downloading and loading a newer release.

Every release should provide all three browser assets: `veyro-chrome.zip`, `veyro-brave.zip`, and `veyro-firefox.zip`. The repository source archive is not an installable extension package.

## What Veyro does

- Detects supported employer job boards automatically.
- Retrieves published job listings and descriptions through provider job-board interfaces.
- Evaluates location, work authorization, sponsorship, timezone, workplace and employment-type signals against your local candidate profile.
- Optionally parses a PDF, DOCX or TXT resume locally and compares listed skills and project evidence with each job.
- Combines eligibility and resume relevance into one compact job-card status; WHY? keeps the two explanations separate. Missing resume keywords are treated as evidence gaps, not proof of inability. Preferred skills do not lower the match assessment, and missing stated skills lead to review rather than automatic rejection. Scanned PDFs and complex PDF encodings may require a text-based copy.
- Adds an on-page status and short explanation to detected job cards.
- Keeps scan summaries, history, profile preferences and blacklist entries in browser extension storage.
- Provides profile editing, data export and personal-data clearing controls.
- Works without a Veyro account, signup, subscription or Veyro-hosted backend.

## Supported ATS platforms

| ATS | Supported career-page patterns | Data source |
| --- | --- | --- |
| Greenhouse | `boards.greenhouse.io`, `job-boards.greenhouse.io`, `job-boards.eu.greenhouse.io`, selected `my.greenhouse.io` search page | Public Greenhouse Job Board API |
| Lever | `jobs.lever.co`, `jobs.eu.lever.co` | Public Lever Postings API |
| Ashby | `jobs.ashbyhq.com` | Public Ashby Job Postings API |
| Workable | `apply.workable.com` and company `*.workable.com` career pages | Public Workable account job-board endpoint |

Veyro identifies the employer's board from its career-page URL. These interfaces return listings for an individual employer board; they are not a global job search API. Coverage depends on the employer's ATS configuration, public listing availability and page markup. Some custom career sites may not be detectable even when their employer uses one of these ATS products.

LinkedIn, Indeed, SmartRecruiters, Recruitee and Workday are not integrated in this release. Veyro does not scrape LinkedIn or bypass login, access controls or anti-automation measures.

## Browser support

Chrome is the primary recommended browser for Veyro. Chrome and Brave both use the Chromium Manifest V3 build and support a persistent **Load unpacked** installation. Once loaded, Veyro remains installed across browser restarts, provided its extracted folder is not moved or deleted.

Firefox has a separate build using Firefox's background-script configuration and a bundled classic content script. The supplied ZIP is loaded through **Load Temporary Add-on**, which Firefox removes when the browser restarts. A persistent Firefox installation requires a Mozilla-signed package and an appropriate distribution channel; this repository release does not provide a signed Firefox add-on.

Safari is not supported. Browser behavior can vary by version; consult release notes for known limitations.

## Privacy at a glance

- Candidate profile, parsed resume profile, preferences, scan summaries, scan history and blacklist entries are stored locally in browser extension storage. The original resume file is parsed in memory and is not retained.
- Veyro does not operate an account service or Veyro-hosted database in this release.
- Veyro requests publicly available job information from the relevant ATS provider endpoint. Your candidate profile is not intentionally included in those requests.
- ATS providers and network intermediaries may receive ordinary connection metadata such as your IP address and request metadata.
- The extension does not include Veyro-operated analytics, advertising, tracking pixels or third-party analytics SDKs.

Read the full [Privacy Policy](PRIVACY.md) before use.

## Permissions

- `storage`: stores your profile, parsed resume profile, preferences, scan summary, history and blacklist locally.
- `activeTab`: supports browser access to the active tab where granted by the browser.
- Host access is limited to public ATS API hosts used to retrieve listings: Greenhouse, Lever, Ashby and Workable.
- Content scripts run only on the supported career-page host patterns listed in the browser manifest.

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

Veyro is an independent project and is not affiliated with, endorsed by or sponsored by Greenhouse Software, Lever, Ashby, Workable, Google, Brave Software, Mozilla or any employer whose listings may appear. Product and company names are used only to identify supported services.

These project policy documents are informational templates, not legal advice or a substitute for jurisdiction-specific legal review.

## Project status

Veyro's current release supports Greenhouse, Lever, Ashby and Workable public career boards. Resume parsing and resume-to-job matching are included in Veyro 1.2. Application submission and LinkedIn integration are not included.
