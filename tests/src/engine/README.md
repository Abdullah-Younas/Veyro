# Veyro analysis engine

The engine is deterministic, local-only JavaScript. It has no React, Chrome, network, storage, AI or paid-service dependencies.

## Public API

```js
import { analyzeJob } from './engine/index.js';

const report = analyzeJob(
  { title: 'Frontend Engineer', company: 'Example', description: jobDescription },
  {
    countryOfResidence: 'PK',
    workAuthorizationCountries: ['PK'],
    requiresVisaSponsorship: true,
    willingToRelocate: false,
    willingToWorkOnsite: false,
    willingToWorkHybrid: true,
    timezone: 'Asia/Karachi'
  },
  { now: '2026-12-12T00:00:00Z', knownFingerprints: [] }
);
```

`countryOfResidence` and `workAuthorizationCountries` are deliberately separate. Applicant-country restrictions are extracted only when location is connected to candidate eligibility language. Office and workplace locations are recorded separately and are not automatically treated as residence restrictions. Mentioning a country as a customer market, client location or travel destination is not treated as a candidate restriction.

The three eligibility outcomes are `eligible`, `restricted` and `uncertain`. Missing location information never implies worldwide eligibility. Evidence contains the full source sentence plus a `matchedText` field when a rule identifies an exact phrase; evidence confidence is a heuristic, not a statistical probability.

## Known MVP boundaries

- Country/region coverage is a curated alias set, not a legal jurisdiction database.
- EU and EEA membership are curated sets; APAC, LATAM and EMEA are approximate product groupings, not legal or immigration classifications.
- Timezone detection distinguishes mandatory, preferred and flexible wording, and can compare explicit UTC offsets with an IANA timezone. It does not calculate actual overlapping working hours yet.
- Date extraction supports explicit relative ages and ISO dates, not every job-board date format.
- Duplicate detection is a deterministic local fingerprint, not semantic similarity.
- Regex evidence can be ambiguous. Review `uncertain` and conflicting evidence rather than treating a score as legal advice.
