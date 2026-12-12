import { normalizeText } from './utils/text.js';
import { COUNTRIES } from './countries.js';
import { finalizeEvidence } from './evidence.js';
import { classifyEmployment } from './rules/classification.js';
import { analyzeGeography } from './rules/geography.js';
import { analyzeVisa } from './rules/visa.js';
import { analyzeAuthorization } from './rules/authorization.js';
import { analyzeTimezone, evaluateTimezoneCompatibility } from './rules/timezone.js';
import { analyzeStaffingSignals } from './rules/staffing.js';
import { analyzeListingAge, createListingFingerprint, detectDuplicate } from './rules/listingQuality.js';
import { analyzeWorkplace } from './rules/workplace.js';
import { analyzeExportControl } from './rules/exportControl.js';

const REGION_COUNTRIES = {
  EU: new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']),
  EEA: new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO']),
  NORTH_AMERICA: new Set(['US', 'CA', 'MX']),
  LATAM: new Set(['AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'SV', 'GT', 'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'UY', 'VE']),
  APAC: new Set(['AU', 'NZ', 'IN', 'PK', 'SG', 'JP', 'KR', 'PH', 'ID', 'MY', 'CN', 'TH', 'VN']),
  EMEA: new Set(['GB', 'DE', 'FR', 'ES', 'IT', 'NL', 'IE', 'PT', 'AE', 'ZA', 'CH', 'SE', 'NO', 'DK', 'PL', 'TR', 'IL', 'EG', 'KE', 'GH', 'SA', 'QA', 'NG']),
  UK_IRELAND: new Set(['GB', 'IE'])
};

function toCountryCode(value) {
  if (!value) return null;
  const normalized = String(value).trim().toLowerCase();
  const country = COUNTRIES.find((item) => item.code.toLowerCase() === normalized || item.name.toLowerCase() === normalized || item.aliases.some((alias) => alias.toLowerCase() === normalized));
  return country?.code ?? String(value).trim().toUpperCase();
}

function restrictionIncludesCandidate(restriction, residence) {
  if (!residence) return null;
  if (restriction.type === 'country') return restriction.code === residence;
  const members = REGION_COUNTRIES[restriction.id];
  return members ? members.has(residence) : null;
}

function buildEligibility({ profile, employment, geography, visa, authorization, timezone, workplace, exportControl }) {
  const blockers = [];
  const uncertainties = [];
  const supporting = [];
  const residence = toCountryCode(profile.countryOfResidence);

  if (geography.scope === 'worldwide') {
    if (residence) supporting.push({ code: 'worldwide_scope', explanation: 'The listing explicitly says candidates may work from anywhere worldwide.' });
    else uncertainties.push({ code: 'residence_missing', explanation: 'The listing is worldwide, but your country of residence is not set in your profile.' });
  } else if (geography.restrictions.length) {
    const groups = [...new Map(geography.restrictions.map((item) => [item.evidence, geography.restrictions.filter((candidate) => candidate.evidence === item.evidence)])).values()];
    const groupMatches = groups.map((group) => group.map((restriction) => restrictionIncludesCandidate(restriction, residence)));
    if (groupMatches.some((matches) => matches.every((match) => match === false))) blockers.push({ code: 'country_not_eligible', explanation: `The listing's stated geographic scope does not include ${profile.countryOfResidence || 'your country of residence'}.` });
    else if (groupMatches.every((matches) => matches.some((match) => match === true))) supporting.push({ code: 'country_in_scope', explanation: 'Your country of residence matches the explicitly stated geographic scope.' });
    else uncertainties.push({ code: 'geographic_scope_unresolved', explanation: 'The listing names a geographic scope, but it could not be matched confidently to your profile.' });
  } else if (['remote', 'fully_remote'].includes(employment.arrangement) && residence) {
    supporting.push({ code: 'remote_no_location_restriction', explanation: 'The role is remote and the listing does not state a country, state or city restriction. No location conflict with your residence was found.' });
  } else if (['remote', 'fully_remote'].includes(employment.arrangement)) {
    uncertainties.push({ code: 'residence_missing', explanation: 'Your country of residence is not set, so Veyro cannot compare this remote role against your location.' });
  } else if (!(workplace.locations.length && residence)) {
    uncertainties.push({ code: 'geography_not_stated', explanation: 'The listing does not explicitly establish which countries may apply.' });
  }

  if (authorization.status === 'required') {
    const hasAuthorizationProfile = Array.isArray(profile.workAuthorizationCountries);
    const authorized = (profile.workAuthorizationCountries ?? []).map(toCountryCode);
    if (authorization.requiredCountries.length) {
      const requiredCodes = authorization.requiredCountries.map((item) => item.code);
      if (requiredCodes.some((code) => authorized.includes(code))) supporting.push({ code: 'required_jurisdiction_authorized', explanation: 'Your profile lists work authorization in at least one jurisdiction required by the listing.' });
      else if (hasAuthorizationProfile) blockers.push({ code: 'existing_authorization_missing', explanation: `The listing requires existing work authorization in ${authorization.requiredCountries.map((item) => item.name).join(', ')}, which is not listed in your profile.` });
      else uncertainties.push({ code: 'authorization_profile_missing', explanation: 'The listing specifies a work-authorization jurisdiction, but your work-authorization countries are not configured.' });
    } else if (hasAuthorizationProfile && authorized.length === 0) {
      blockers.push({ code: 'existing_authorization_missing', explanation: 'The listing requires existing work authorization, but your profile does not list any authorized country.' });
    } else {
      uncertainties.push({ code: 'authorization_scope_unclear', explanation: 'The listing requires existing work authorization, but does not identify the relevant jurisdiction clearly enough to compare with your profile.' });
    }
  }
  const remoteAllowedFromResidence = ['remote', 'fully_remote'].includes(employment.arrangement)
    && geography.restrictions.length > 0
    && geography.restrictions.some((restriction) => restrictionIncludesCandidate(restriction, residence) === true);
  if (profile.requiresVisaSponsorship && visa.status === 'unavailable' && !remoteAllowedFromResidence) blockers.push({ code: 'sponsorship_unavailable', explanation: 'You require visa sponsorship, but the listing explicitly says it is unavailable for this hiring location.' });
  // Do not demand visa sponsorship merely because the listing is silent. A remote role
  // performed from the candidate's country does not inherently require an employment visa.
  // Only an explicit sponsorship refusal is a blocker; explicit authorization requirements
  // are evaluated separately above.

  if (employment.arrangement === 'onsite' || employment.arrangement === 'hybrid') {
    if (workplace.relocation === 'required' && profile.willingToRelocate === false) blockers.push({ code: 'relocation_unwilling', explanation: 'The listing indicates relocation is required, but your profile says you are not willing to relocate.' });
    else if (workplace.relocation === 'required' && profile.willingToRelocate == null) uncertainties.push({ code: 'relocation_preference_missing', explanation: 'The listing requires relocation, but your relocation preference is not set.' });
    if (employment.arrangement === 'onsite' && profile.willingToWorkOnsite === false) blockers.push({ code: 'onsite_unwilling', explanation: 'The role is on-site, while your profile indicates you are not willing to work on-site.' });
    if (employment.arrangement === 'hybrid' && profile.willingToWorkHybrid === false) blockers.push({ code: 'hybrid_unwilling', explanation: 'The role is hybrid, while your profile indicates you are not willing to work hybrid.' });
    for (const location of workplace.locations) {
      if (location.type !== 'country' || !residence) continue;
      if (location.code === residence) {
        supporting.push({ code: 'workplace_location_matches_residence', explanation: `The workplace is in ${location.name}, which matches your country of residence.` });
        continue;
      }
      if (profile.willingToRelocate === false) blockers.push({ code: 'workplace_location_mismatch', explanation: `The workplace is in ${location.name}, but your profile says you are not willing to relocate.` });
      else if (profile.willingToRelocate == null) uncertainties.push({ code: 'workplace_relocation_preference_missing', explanation: `The workplace is in ${location.name}; your relocation preference is not set.` });
      else supporting.push({ code: 'relocation_willing', explanation: `The workplace is in ${location.name}, and your profile indicates willingness to relocate.` });
    }
  }

  if (['mandatory', 'conflicting'].includes(timezone.status)) {
    uncertainties.push({ code: 'timezone_overlap_needs_review', explanation: profile.timezone
      ? `The listing contains a mandatory or conflicting timezone requirement. Compare its working-hour overlap with your ${profile.timezone} timezone.`
      : 'The listing contains a mandatory or conflicting timezone requirement, but your timezone is not set in your profile.' });
  }

  if (exportControl && exportControl.status !== 'not_stated') {
    uncertainties.push({ code: 'export_control_review', explanation: exportControl.status === 'restricted'
      ? 'The listing states an explicit export-control or U.S.-person eligibility condition. Veyro cannot determine your legal status from residence or work authorization alone; review the employer’s requirements.'
      : 'The listing mentions export-controlled information or licensing. This does not by itself prove ineligibility, so the employer’s access requirements need human review.' });
  }

  let status = 'uncertain';
  if (blockers.length) status = 'restricted';
  else if (uncertainties.length === 0 && (
    (geography.scope === 'worldwide' && supporting.some((item) => item.code === 'worldwide_scope')) ||
    (['remote', 'fully_remote'].includes(employment.arrangement) && supporting.some((item) => item.code === 'remote_no_location_restriction')) ||
    (geography.restrictions.length > 0 && supporting.some((item) => item.code === 'country_in_scope')) ||
    (workplace.locations.length > 0 && supporting.some((item) => ['relocation_willing', 'workplace_location_matches_residence'].includes(item.code)) )
  )) status = 'eligible';
  return { status, blockers, supporting, uncertainties };
}

export function analyzeJob(input = {}, profile = {}, options = {}) {
  const description = normalizeText(typeof input === 'string' ? input : input.description ?? '');
  const listing = typeof input === 'string' ? {} : input;
  if (!description) {
    return { eligibility: { status: 'uncertain', blockers: [], supporting: [], uncertainties: [{ code: 'empty_description', explanation: 'Paste a job description to analyze eligibility.' }] }, employment: { arrangement: 'unknown', arrangements: [], engagementTypes: [], geographicScope: 'unspecified', geographicRestrictions: [], workplaceLocations: [] }, restrictions: [], evidence: [], quality: { staffing: { detected: false, confidence: 0 }, age: { status: 'unknown' }, duplicate: { isDuplicate: false } } };
  }

  const employment = classifyEmployment(description);
  const geography = analyzeGeography(description);
  const visa = analyzeVisa(description);
  const authorization = analyzeAuthorization(description);
  const timezone = analyzeTimezone(description);
  const staffing = analyzeStaffingSignals(description);
  const age = analyzeListingAge(description, { now: options.now, staleAfterDays: options.staleAfterDays });
  const workplace = analyzeWorkplace(description);
  const exportControl = analyzeExportControl(description);
  const timezoneCompatibility = evaluateTimezoneCompatibility(timezone, profile.timezone, options.now ? new Date(options.now) : new Date());
  const fingerprint = createListingFingerprint({ title: listing.title, company: listing.company, location: listing.location, description });
  const duplicate = detectDuplicate(fingerprint, options.knownFingerprints ?? []);

  const allEvidence = finalizeEvidence([
    ...employment.evidence, ...geography.evidence, ...visa.evidence, ...authorization.evidence,
    ...timezone.evidence, ...staffing.evidence, ...age.evidence, ...workplace.evidence, ...exportControl.evidence
  ]);
  const eligibility = buildEligibility({ profile, employment, geography, visa, authorization, timezone, workplace, exportControl });
  const qualitySignals = [];
  if (staffing.detected) qualitySignals.push({ type: 'staffing_agency_signal', severity: 'info', explanation: 'The listing contains language associated with third-party recruiting.' });
  if (age.status === 'possibly_stale') qualitySignals.push({ type: 'possibly_stale', severity: 'warning', explanation: 'The listing may be old; confirm that it is still open.' });
  if (duplicate.isDuplicate) qualitySignals.push({ type: 'duplicate', severity: 'warning', explanation: 'A matching listing fingerprint already exists in local history.' });
  if (employment.arrangement === 'unknown') qualitySignals.push({ type: 'arrangement_unclear', severity: 'info', explanation: 'The work arrangement is not clearly stated.' });

  return {
    eligibility,
    employment: {
      arrangement: employment.arrangement,
      arrangements: employment.arrangements,
      engagementTypes: employment.engagementTypes,
      geographicScope: geography.scope,
      geographicRestrictions: geography.restrictions,
      relocation: workplace.relocation,
      workplaceLocations: workplace.locations.map(({ index, ...location }) => location),
      officeAttendance: workplace.officeAttendance
    },
    requirements: { visaSponsorship: visa.status, workAuthorization: authorization.status, requiredWorkAuthorizationCountries: authorization.requiredCountries, timezone: timezone.status, timezoneCompatibility, exportControl: exportControl.status },
    restrictions: [...eligibility.blockers, ...geography.restrictions.map((item) => ({ code: 'geographic_scope', ...item }))],
    evidence: allEvidence,
    quality: { staffing, age, duplicate, signals: qualitySignals },
    fingerprint,
    summary: buildSummary(eligibility.status, employment, geography, visa, authorization)
  };
}

function buildSummary(status, employment, geography, visa, authorization) {
  const arrangement = employment.arrangement.replace('_', ' ');
  if (status === 'restricted') return `This listing contains at least one requirement that conflicts with the candidate profile. Review the matched evidence before applying.`;
  if (status === 'eligible' && geography.scope === 'worldwide') return `The listing explicitly allows work from anywhere worldwide. Confirm any remaining work-authorization and employer requirements before applying.`;
  if (status === 'eligible') return `Your country matches an explicitly stated geographic scope. Confirm any remaining work-authorization and employer requirements before applying.`;
  if (!geography.restrictions.length) return `The listing does not establish a clear geographic eligibility scope. It should not be treated as worldwide based on missing restrictions.`;
  return `The listing appears to describe a ${arrangement} role, but the available evidence is not sufficient to confirm eligibility.`;
}

export { createListingFingerprint, detectDuplicate } from './rules/listingQuality.js';
