# Veyro 1.1.0 - Multi-ATS integrations

## Added

- Lever public Postings API integration, including global and EU job boards.
- Ashby public Job Postings API integration.
- Workable public account job-board integration.
- Shared ATS URL detection and normalization layer so all supported providers use the same eligibility engine.
- Provider-specific host permissions and career-page match patterns.
- Adapter tests for board detection and normalized job records.
- Updated README, engine integration notes, privacy policy, terms and security policy.

## Scope and limitations

- Supported providers: Greenhouse, Lever, Ashby and Workable.
- Listings are fetched per employer board; these integrations do not provide cross-company job search.
- Custom career pages, altered page markup, private listings and provider-side endpoint changes may affect detection or coverage.
- LinkedIn, Indeed, SmartRecruiters, Recruitee, Workday and Safari are not supported.
- The integrations use public listing endpoints only. No ATS credentials or candidate profile are sent to those endpoints.
