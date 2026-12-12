import { describe, expect, it } from 'vitest';
import { analyzeJob, createListingFingerprint, detectDuplicate } from './index.js';
import { analyzeVisa } from './rules/visa.js';
import { analyzeAuthorization } from './rules/authorization.js';
import { analyzeTimezone, evaluateTimezoneCompatibility } from './rules/timezone.js';
import { analyzeStaffingSignals } from './rules/staffing.js';
import { analyzeListingAge } from './rules/listingQuality.js';

const profilePK = {
  countryOfResidence: 'PK',
  workAuthorizationCountries: ['PK'],
  requiresVisaSponsorship: false,
  willingToRelocate: false,
  willingToWorkOnsite: false,
  willingToWorkHybrid: true,
  timezone: 'Asia/Karachi'
};

describe('employment classification', () => {
  it('classifies explicit worldwide remote roles', () => {
    const report = analyzeJob('Fully remote. Work from anywhere in the world.');
    expect(report.employment.arrangement).toBe('fully_remote');
    expect(report.eligibility.status).toBe('uncertain');
  });
  it('recognizes an explicit worldwide eligibility statement', () => {
    const report = analyzeJob('Fully remote. Work from anywhere in the world.', profilePK);
    expect(report.employment.geographicScope).toBe('worldwide');
    expect(report.eligibility.status).toBe('eligible');
  });
  it('does not require visa sponsorship merely because a remote listing is silent about it', () => {
    const report = analyzeJob('Worldwide remote role.', { ...profilePK, requiresVisaSponsorship: true });
    expect(report.eligibility.status).toBe('eligible');
    expect(report.eligibility.uncertainties.some((item) => item.code === 'sponsorship_unclear')).toBe(false);
  });

  it('does not infer worldwide eligibility from a generic remote label', () => {
    const report = analyzeJob('Remote software engineer.');
    expect(report.employment.arrangement).toBe('remote');
    expect(report.eligibility.status).toBe('uncertain');
  });
  it('treats an unrestricted remote role as applicable from the configured residence', () => {
    const report = analyzeJob('Remote software engineer.', profilePK);
    expect(report.employment.arrangement).toBe('remote');
    expect(report.eligibility.status).toBe('eligible');
  });
  it('does not classify an explicitly non-remote role as remote', () => {
    const report = analyzeJob('This is not a remote role. Office-based in London.');
    expect(report.employment.arrangements).not.toContain('remote');
  });
  it('recognizes compact remote location labels such as Remote - US', () => {
    const report = analyzeJob('Remote - US.', profilePK);
    expect(report.eligibility.status).toBe('restricted');
  });
  it('detects US-only remote restrictions', () => {
    const report = analyzeJob('Remote role. US applicants only.', profilePK);
    expect(report.eligibility.status).toBe('restricted');
    expect(report.eligibility.blockers[0].code).toBe('country_not_eligible');
  });
  it('detects UK-only remote restrictions', () => {
    const report = analyzeJob('Remote position. Candidates must be based in the UK.', profilePK);
    expect(report.eligibility.status).toBe('restricted');
  });
  it('matches regional eligibility against country membership', () => {
    const report = analyzeJob('Remote in EU only.', { countryOfResidence: 'AT' });
    expect(report.employment.geographicScope).toBe('regional');
    expect(report.eligibility.status).toBe('eligible');
  });
  it('recognizes country-specific eligibility when the candidate country is included', () => {
    const report = analyzeJob('Remote role. Applicants in Pakistan and India are eligible.', profilePK);
    expect(report.eligibility.status).toBe('eligible');
  });
  it('treats Greenhouse remote location chips as permitted candidate locations', () => {
    const report = analyzeJob('Senior Engineer. Remote applicants may be based in Pakistan, United States, India.', { ...profilePK, requiresVisaSponsorship: true });
    expect(report.eligibility.status).toBe('eligible');
    expect(report.eligibility.uncertainties).toHaveLength(0);
  });
  it('supports hybrid and on-site as distinct arrangements', () => {
    expect(analyzeJob('Hybrid role, three days per week in office.').employment.arrangement).toBe('hybrid');
    expect(analyzeJob('On-site role at our office.').employment.arrangement).toBe('onsite');
  });
  it('detects relocation requirements and office attendance separately', () => {
    const report = analyzeJob('Hybrid role. Relocation required. Three days per week in the office.');
    expect(report.employment.relocation).toBe('required');
    expect(report.employment.officeAttendance).toHaveLength(1);
  });
  it('recognizes office attendance written with a number word', () => {
    const report = analyzeJob('Hybrid role. Three days per week in the office.');
    expect(report.employment.officeAttendance).toHaveLength(1);
  });
  it('matches an on-site workplace against the candidate residence', () => {
    const report = analyzeJob('On-site in Germany.', { countryOfResidence: 'DE', willingToWorkOnsite: true });
    expect(report.eligibility.status).toBe('eligible');
    expect(report.evidence.some((item) => item.category === 'workplace_location' && item.matchedText === 'Germany')).toBe(true);
  });
  it('allows a willing candidate to consider an out-of-country workplace', () => {
    const report = analyzeJob('On-site in Germany.', { countryOfResidence: 'PK', willingToRelocate: true, willingToWorkOnsite: true });
    expect(report.eligibility.status).toBe('eligible');
  });
  it('treats an ambiguous hybrid base as workplace context rather than a confirmed residence restriction', () => {
    const report = analyzeJob('Hybrid role based in Canada.', { countryOfResidence: 'PK', willingToRelocate: true, willingToWorkHybrid: true });
    expect(report.employment.geographicRestrictions).toHaveLength(0);
    expect(report.employment.workplaceLocations[0].code).toBe('CA');
  });
  it('blocks an unwilling candidate when relocation is explicitly required', () => {
    const report = analyzeJob('On-site role. Relocation required.', { countryOfResidence: 'PK', willingToRelocate: false, willingToWorkOnsite: false });
    expect(report.eligibility.status).toBe('restricted');
  });
  it('supports multiple engagement attributes', () => {
    const report = analyzeJob('Fully remote, 6-month contract internship.');
    expect(report.employment.arrangement).toBe('fully_remote');
    expect(report.employment.engagementTypes).toEqual(expect.arrayContaining(['contract', 'internship']));
  });
  it('does not treat client locations as candidate restrictions', () => {
    const report = analyzeJob('Remote role supporting customers in the United States and Canada.');
    expect(report.employment.geographicRestrictions).toHaveLength(0);
    expect(report.eligibility.status).toBe('uncertain');
  });
  it('preserves negation around remote wording', () => {
    const report = analyzeJob('This is not a fully remote role. Office-based in London.');
    expect(report.employment.arrangements).not.toContain('fully_remote');
    expect(report.employment.arrangement).toBe('onsite');
  });
  it('does not turn an ambiguous country mention into a restriction', () => {
    const report = analyzeJob('We have a large US customer base and are hiring engineers.');
    expect(report.employment.geographicRestrictions).toHaveLength(0);
  });
});

describe('visa and work authorization', () => {
  it('detects sponsorship available', () => expect(analyzeVisa('Visa sponsorship available for qualified candidates.').status).toBe('available'));
  it('detects sponsorship unavailable', () => expect(analyzeVisa('No visa sponsorship is available.').status).toBe('unavailable'));
  it('does not confuse sponsorship may be available with a guarantee', () => expect(analyzeVisa('Visa sponsorship may be available.').status).toBe('unclear'));
  it('detects an explicit statement that the employer does not sponsor visas', () => expect(analyzeVisa('We do not sponsor visas.').status).toBe('unavailable'));
  it('detects an existing authorization requirement', () => expect(analyzeAuthorization('Must already have the right to work in the United States.').status).toBe('required'));
  it('treats eligible to work in a country as an authorization requirement, not a residence restriction', () => {
    const report = analyzeJob('Remote role. Must be eligible to work in the United States.', { countryOfResidence: 'PK', workAuthorizationCountries: ['US'] });
    expect(report.employment.geographicRestrictions).toHaveLength(0);
    expect(report.requirements.requiredWorkAuthorizationCountries[0].code).toBe('US');
  });
  it('does not flag an unrelated use of the word authorization', () => expect(analyzeAuthorization('Authorization to access our internal tools is provided.').status).toBe('not_stated'));
  it('restricts a candidate who requires sponsorship when the employer says no', () => {
    const report = analyzeJob('Remote role. Pakistan applicants eligible. No visa sponsorship.', { ...profilePK, requiresVisaSponsorship: true });
    expect(report.eligibility.status).toBe('restricted');
    expect(report.eligibility.blockers.some((item) => item.code === 'sponsorship_unavailable')).toBe(true);
  });
});

describe('timezone analysis', () => {
  it('detects mandatory timezone overlap', () => expect(analyzeTimezone('Must overlap with UTC+2 working hours.').status).toBe('mandatory'));
  it('detects preferred timezone without making it mandatory', () => expect(analyzeTimezone('UK timezone preferred.').status).toBe('preferred'));
  it('does not mistake flexible hours for a mandatory timezone', () => expect(analyzeTimezone('Flexible working hours, any timezone.').status).toBe('flexible'));
  it('does not infer timezone restriction from a casual country mention', () => expect(analyzeTimezone('We have offices in Germany.').status).toBe('not_stated'));
  it('compares explicit UTC offsets with an IANA candidate timezone without guessing an overlap outcome', () => {
    const requirement = analyzeTimezone('Must overlap with UTC+2 working hours.');
    const result = evaluateTimezoneCompatibility(requirement, 'Asia/Karachi', new Date('2026-12-12T12:00:00Z'));
    expect(result.status).toBe('offset_comparable');
    expect(result.nearestDifferenceMinutes).toBe(180);
  });
});

describe('quality signals', () => {
  it('detects staffing agency language', () => expect(analyzeStaffingSignals('We are a recruitment agency hiring on behalf of our client.').detected).toBe(true));
  it('does not flag ordinary direct-employer language as an agency', () => expect(analyzeStaffingSignals('Join our product engineering team and build our platform.').detected).toBe(false));
  it('detects old listings using a deterministic reference date', () => {
    const result = analyzeListingAge('Posted 6 weeks ago.', { now: '2026-12-12T00:00:00Z' });
    expect(result.daysOld).toBe(42);
    expect(result.status).toBe('possibly_stale');
  });
  it('does not claim an age when no date is present', () => expect(analyzeListingAge('Frontend Engineer.').status).toBe('unknown'));
  it('creates stable fingerprints independent of casing and whitespace', () => {
    const a = createListingFingerprint({ title: 'Frontend Engineer', company: 'Acme', description: 'Build apps' });
    const b = createListingFingerprint({ title: ' frontend   engineer ', company: 'ACME', description: 'Build apps' });
    expect(a).toBe(b);
  });
  it('detects a duplicate fingerprint in local history', () => {
    const fingerprint = createListingFingerprint({ title: 'Engineer', company: 'Acme' });
    expect(detectDuplicate(fingerprint, [fingerprint]).isDuplicate).toBe(true);
  });
  it('does not flag a different fingerprint as a duplicate', () => {
    expect(detectDuplicate('veyro-abc', ['veyro-def']).isDuplicate).toBe(false);
  });
});

describe('evidence and uncertainty', () => {
  it('preserves the exact matched phrase and its source sentence', () => {
    const report = analyzeJob('Remote role. Candidates must be based in the United Kingdom.');
    const evidence = report.evidence.find((item) => item.category === 'geographic_eligibility');
    expect(evidence.matchedText.toLowerCase()).toBe('united kingdom');
    expect(evidence.text).toBe('Candidates must be based in the United Kingdom.');
  });
  it('never marks an empty or underspecified description eligible', () => {
    expect(analyzeJob('').eligibility.status).toBe('uncertain');
    expect(analyzeJob('Software Engineer. Competitive salary.').eligibility.status).toBe('uncertain');
  });
  it('checks work authorization against the required jurisdiction, not residence', () => {
    const report = analyzeJob('Remote role. Must already have the right to work in the United States.', { countryOfResidence: 'PK', workAuthorizationCountries: ['US'] });
    expect(report.eligibility.status).toBe('eligible');
    expect(report.requirements.requiredWorkAuthorizationCountries[0].code).toBe('US');
    expect(report.eligibility.blockers.some((item) => item.code === 'existing_authorization_missing')).toBe(false);
  });
  it('blocks when the candidate lacks authorization in the required jurisdiction', () => {
    const report = analyzeJob('Remote role. Must already have the right to work in the United States.', { countryOfResidence: 'PK', workAuthorizationCountries: ['PK'] });
    expect(report.eligibility.status).toBe('restricted');
  });
  it('keeps residence and work authorization as separate profile fields', () => {
    const report = analyzeJob('Remote role. Applicants in Pakistan only. Existing work authorization required.', { countryOfResidence: 'PK', workAuthorizationCountries: [] });
    expect(report.eligibility.status).toBe('restricted');
    expect(report.eligibility.blockers.some((item) => item.code === 'existing_authorization_missing')).toBe(true);
  });
});

describe('export-control and location evidence', () => {
  it('restricts a Pakistan-based profile when the role is explicitly based in the US or Canada', () => {
    const report = analyzeJob('This is a full-time, remote position based in the United States or Canada.', profilePK);
    expect(report.eligibility.status).toBe('restricted');
    expect(report.eligibility.blockers.some((item) => item.code === 'country_not_eligible')).toBe(true);
  });

  it('does not treat an export-control mention alone as proof of ineligibility', () => {
    const report = analyzeJob('Worldwide remote role. Access to export-controlled information may be required.', profilePK);
    expect(report.requirements.exportControl).toBe('review_required');
    expect(report.eligibility.status).toBe('uncertain');
    expect(report.eligibility.blockers.some((item) => item.code === 'country_not_eligible')).toBe(false);
    expect(report.evidence.some((item) => item.category === 'export_control')).toBe(true);
  });

  it('detects office attendance phrased as working from that office three days per week', () => {
    const report = analyzeJob('Hybrid role. If located near an office, you are expected to work from that office 3 days per week.', profilePK);
    expect(report.employment.officeAttendance).toContain('work from that office 3 days per week');
    expect(report.evidence.some((item) => item.category === 'office_attendance')).toBe(true);
  });

  it('keeps mandatory timezone requirements visible as unresolved until overlap is checked', () => {
    const report = analyzeJob('Worldwide remote role. Must overlap with US working hours.', profilePK);
    expect(report.eligibility.status).toBe('uncertain');
    expect(report.eligibility.uncertainties.some((item) => item.code === 'timezone_overlap_needs_review')).toBe(true);
  });
});
