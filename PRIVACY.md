# Veyro Privacy Policy

**Effective date: 17 December 2026**

Veyro is a browser extension designed to evaluate publicly available job listings from supported ATS providers against a candidate profile stored in the user's browser. This policy describes the data handled by the Veyro 1.2.0 extension.

## 1. Data stored by Veyro

Depending on the features you use, Veyro stores the following information in your browser's extension-local storage:

- Candidate profile information and job preferences that you enter, such as your country, work-authorisation details, sponsorship preference, timezone, relocation preference, workplace preference and employment types.
- A parsed resume profile, if you upload a resume. It can include detected skill names, short project and experience text excerpts, a stated experience-years figure, the source filename and parsing metadata.
- Job scan summaries and locally retained scan history, which may include job titles, employer names, listing URLs, combined assessment outcomes and rule explanations.
- Company names that you add to the blacklist.
- Extension settings and schema/version information.

The original PDF, DOCX or TXT file is processed locally in memory and is not retained by Veyro. The extracted resume profile is stored using the browser's extension storage API. Veyro's project does not operate a remote account system or Veyro-hosted database for this release.

## 2. Data transmitted by Veyro

Veyro requests publicly available job-board data from the provider used by the employer. Current integrations retrieve published listings from Greenhouse (`boards-api.greenhouse.io`), Lever (`api.lever.co` or `api.eu.lever.co`), Ashby (`api.ashbyhq.com`) and Workable (`www.workable.com`). Requests retrieve employer-board listings and, where the provider exposes them, job descriptions so the extension can evaluate them.

Veyro does not intentionally include your candidate profile, scan history, blacklist or other personal profile data in these ATS requests. The request is for public job information, not for uploading your profile.

The relevant ATS provider and network providers involved in delivering its API may receive ordinary connection information, such as an IP address and request metadata, under their own policies. Review the relevant provider's privacy documentation for details of its processing.

## 3. Analytics, advertising and sale of data

The Veyro 1.2.0 source does not include Veyro-operated analytics, advertising, tracking pixels or third-party analytics SDKs. Veyro does not sell personal information. There is no Veyro account or profile-sync service in this release.

## 4. Data retention and deletion

Your profile and local Veyro records remain in the browser until you remove them using the extension's available personal-data controls, clear the browser's extension data, or uninstall the extension. Browser backup, synchronization or device-management features are controlled by the browser and its settings, not by Veyro.

Use the extension's data-clearing controls to remove the parsed resume profile as well as stored Veyro profile and history data. You can also remove the resume profile separately in settings. Exported files are saved wherever you choose and are no longer controlled by the extension; delete those files separately if you no longer need them.

## 5. Permissions and website access

Veyro requests browser storage and active-tab permissions, and host access to the public job-board endpoints for Greenhouse, Lever, Ashby and Workable. Its content script is limited to the supported career-page domains declared in the installed browser build's manifest. Veyro does not request general access to all websites.

## 6. Children

Veyro is a job-search utility and is not designed for children. Do not use it to submit information about a child.

## 7. Security

Veyro stores profile information locally in browser extension storage. No software can guarantee absolute security. Keep your browser and operating system updated, protect access to your device, and do not share exported profile data publicly.

## 8. Changes to this policy

This policy may be updated when Veyro's functionality or data practices change. The effective date at the top will be updated when a new version is published. Material changes should be reviewed before continuing to use a newer release.

## 9. Contact

For privacy questions, use the project's public GitHub repository's Issues or Discussions, if enabled. Do not post personal profile data, job application documents or other sensitive information in a public issue.
