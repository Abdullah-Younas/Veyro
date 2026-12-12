import { escapeRegExp } from './utils/text.js';

export const COUNTRIES = [
  { code: 'US', name: 'United States', aliases: ['US', 'USA', 'U.S.', 'U.S.A.', 'United States', 'United States of America'] },
  { code: 'GB', name: 'United Kingdom', aliases: ['UK', 'U.K.', 'Britain', 'Great Britain', 'United Kingdom', 'England', 'Scotland', 'Wales', 'Northern Ireland'] },
  { code: 'CA', name: 'Canada', aliases: ['Canada', 'Canadian'] },
  { code: 'AU', name: 'Australia', aliases: ['Australia', 'Australian'] },
  { code: 'NZ', name: 'New Zealand', aliases: ['New Zealand', 'NZ'] },
  { code: 'PK', name: 'Pakistan', aliases: ['Pakistan', 'Pakistani'] },
  { code: 'IN', name: 'India', aliases: ['India', 'Indian'] },
  { code: 'DE', name: 'Germany', aliases: ['Germany', 'German'] },
  { code: 'FR', name: 'France', aliases: ['France', 'French'] },
  { code: 'ES', name: 'Spain', aliases: ['Spain', 'Spanish'] },
  { code: 'IT', name: 'Italy', aliases: ['Italy', 'Italian'] },
  { code: 'NL', name: 'Netherlands', aliases: ['Netherlands', 'Dutch'] },
  { code: 'IE', name: 'Ireland', aliases: ['Ireland', 'Irish'] },
  { code: 'PT', name: 'Portugal', aliases: ['Portugal', 'Portuguese'] },
  { code: 'BR', name: 'Brazil', aliases: ['Brazil', 'Brazilian'] },
  { code: 'MX', name: 'Mexico', aliases: ['Mexico', 'Mexican'] },
  { code: 'SG', name: 'Singapore', aliases: ['Singapore', 'Singaporean'] },
  { code: 'JP', name: 'Japan', aliases: ['Japan', 'Japanese'] },
  { code: 'KR', name: 'South Korea', aliases: ['South Korea', 'Republic of Korea'] },
  { code: 'AE', name: 'United Arab Emirates', aliases: ['UAE', 'United Arab Emirates', 'Emirates'] },
  { code: 'ZA', name: 'South Africa', aliases: ['South Africa', 'South African'] },
  { code: 'CH', name: 'Switzerland', aliases: ['Switzerland', 'Swiss'] },
  { code: 'SE', name: 'Sweden', aliases: ['Sweden', 'Swedish'] },
  { code: 'NO', name: 'Norway', aliases: ['Norway', 'Norwegian'] },
  { code: 'DK', name: 'Denmark', aliases: ['Denmark', 'Danish'] },
  { code: 'PL', name: 'Poland', aliases: ['Poland', 'Polish'] },
  { code: 'PH', name: 'Philippines', aliases: ['Philippines', 'Filipino'] },
  { code: 'ID', name: 'Indonesia', aliases: ['Indonesia', 'Indonesian'] },
  { code: 'MY', name: 'Malaysia', aliases: ['Malaysia', 'Malaysian'] },
  { code: 'NG', name: 'Nigeria', aliases: ['Nigeria', 'Nigerian'] },
  { code: 'AT', name: 'Austria', aliases: ['Austria', 'Austrian'] },
  { code: 'BE', name: 'Belgium', aliases: ['Belgium', 'Belgian'] },
  { code: 'BG', name: 'Bulgaria', aliases: ['Bulgaria', 'Bulgarian'] },
  { code: 'HR', name: 'Croatia', aliases: ['Croatia', 'Croatian'] },
  { code: 'CY', name: 'Cyprus', aliases: ['Cyprus', 'Cypriot'] },
  { code: 'CZ', name: 'Czechia', aliases: ['Czechia', 'Czech Republic'] },
  { code: 'EE', name: 'Estonia', aliases: ['Estonia', 'Estonian'] },
  { code: 'FI', name: 'Finland', aliases: ['Finland', 'Finnish'] },
  { code: 'GR', name: 'Greece', aliases: ['Greece', 'Greek'] },
  { code: 'HU', name: 'Hungary', aliases: ['Hungary', 'Hungarian'] },
  { code: 'LV', name: 'Latvia', aliases: ['Latvia', 'Latvian'] },
  { code: 'LT', name: 'Lithuania', aliases: ['Lithuania', 'Lithuanian'] },
  { code: 'LU', name: 'Luxembourg', aliases: ['Luxembourg'] },
  { code: 'MT', name: 'Malta', aliases: ['Malta', 'Maltese'] },
  { code: 'RO', name: 'Romania', aliases: ['Romania', 'Romanian'] },
  { code: 'SK', name: 'Slovakia', aliases: ['Slovakia', 'Slovak'] },
  { code: 'SI', name: 'Slovenia', aliases: ['Slovenia', 'Slovenian'] },
  { code: 'IS', name: 'Iceland', aliases: ['Iceland', 'Icelandic'] },
  { code: 'LI', name: 'Liechtenstein', aliases: ['Liechtenstein'] },
  { code: 'AR', name: 'Argentina', aliases: ['Argentina', 'Argentinian'] },
  { code: 'CL', name: 'Chile', aliases: ['Chile', 'Chilean'] },
  { code: 'CO', name: 'Colombia', aliases: ['Colombia', 'Colombian'] },
  { code: 'PE', name: 'Peru', aliases: ['Peru', 'Peruvian'] },
  { code: 'CN', name: 'China', aliases: ['China', 'Chinese'] },
  { code: 'TH', name: 'Thailand', aliases: ['Thailand', 'Thai'] },
  { code: 'VN', name: 'Vietnam', aliases: ['Vietnam', 'Vietnamese'] },
  { code: 'TR', name: 'Turkey', aliases: ['Turkey', 'Türkiye', 'Turkish'] },
  { code: 'IL', name: 'Israel', aliases: ['Israel', 'Israeli'] },
  { code: 'EG', name: 'Egypt', aliases: ['Egypt', 'Egyptian'] },
  { code: 'KE', name: 'Kenya', aliases: ['Kenya', 'Kenyan'] },
  { code: 'GH', name: 'Ghana', aliases: ['Ghana', 'Ghanaian'] },
  { code: 'SA', name: 'Saudi Arabia', aliases: ['Saudi Arabia', 'Saudi'] },
  { code: 'QA', name: 'Qatar', aliases: ['Qatar', 'Qatari'] },
  { code: 'BO', name: 'Bolivia', aliases: ['Bolivia', 'Bolivian'] },
  { code: 'CR', name: 'Costa Rica', aliases: ['Costa Rica', 'Costa Rican'] },
  { code: 'CU', name: 'Cuba', aliases: ['Cuba', 'Cuban'] },
  { code: 'DO', name: 'Dominican Republic', aliases: ['Dominican Republic'] },
  { code: 'EC', name: 'Ecuador', aliases: ['Ecuador', 'Ecuadorian'] },
  { code: 'SV', name: 'El Salvador', aliases: ['El Salvador', 'Salvadoran'] },
  { code: 'GT', name: 'Guatemala', aliases: ['Guatemala', 'Guatemalan'] },
  { code: 'HN', name: 'Honduras', aliases: ['Honduras', 'Honduran'] },
  { code: 'NI', name: 'Nicaragua', aliases: ['Nicaragua', 'Nicaraguan'] },
  { code: 'PA', name: 'Panama', aliases: ['Panama', 'Panamanian'] },
  { code: 'PY', name: 'Paraguay', aliases: ['Paraguay', 'Paraguayan'] },
  { code: 'UY', name: 'Uruguay', aliases: ['Uruguay', 'Uruguayan'] },
  { code: 'VE', name: 'Venezuela', aliases: ['Venezuela', 'Venezuelan'] }
];

export const REGIONS = [
  { id: 'EU', name: 'European Union', aliases: ['European Union', 'EU', 'EU member states'] },
  { id: 'EEA', name: 'European Economic Area', aliases: ['European Economic Area', 'EEA'] },
  { id: 'NORTH_AMERICA', name: 'North America', aliases: ['North America'] },
  { id: 'LATAM', name: 'Latin America', aliases: ['Latin America', 'LATAM'] },
  { id: 'APAC', name: 'Asia-Pacific', aliases: ['Asia-Pacific', 'APAC'] },
  { id: 'EMEA', name: 'Europe, Middle East and Africa', aliases: ['EMEA'] },
  { id: 'UK_IRELAND', name: 'UK and Ireland', aliases: ['UK and Ireland', 'Britain and Ireland'] }
];

export function countryPattern(alias) {
  return new RegExp(`(^|[^\\p{L}])(${escapeRegExp(alias)})(?=$|[^\\p{L}])`, 'giu');
}

export function findCountryMentions(text) {
  const found = [];
  for (const country of COUNTRIES) {
    for (const alias of country.aliases) {
      const pattern = countryPattern(alias);
      for (const match of text.matchAll(pattern)) {
        found.push({ type: 'country', code: country.code, name: country.name, alias: match[2], index: match.index + match[1].length });
      }
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export function findRegionMentions(text) {
  const found = [];
  for (const region of REGIONS) {
    for (const alias of region.aliases) {
      const pattern = countryPattern(alias);
      for (const match of text.matchAll(pattern)) {
        found.push({ type: 'region', id: region.id, name: region.name, alias: match[2], index: match.index + match[1].length });
      }
    }
  }
  return found.sort((a, b) => a.index - b.index);
}
