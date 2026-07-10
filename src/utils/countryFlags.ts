// ISO 3166-1 alpha-2 codes for a broad set of countries. Flag emoji is derived
// from the code so we don't have to hand-maintain ~100 emoji literals.
const COUNTRY_CODES: [string, string][] = [
  ['United States', 'US'], ['Canada', 'CA'], ['Mexico', 'MX'],
  ['United Kingdom', 'GB'], ['Ireland', 'IE'], ['France', 'FR'], ['Germany', 'DE'],
  ['Spain', 'ES'], ['Portugal', 'PT'], ['Italy', 'IT'], ['Netherlands', 'NL'],
  ['Belgium', 'BE'], ['Luxembourg', 'LU'], ['Switzerland', 'CH'], ['Austria', 'AT'],
  ['Sweden', 'SE'], ['Norway', 'NO'], ['Denmark', 'DK'], ['Finland', 'FI'],
  ['Iceland', 'IS'], ['Poland', 'PL'], ['Czech Republic', 'CZ'], ['Slovakia', 'SK'],
  ['Hungary', 'HU'], ['Romania', 'RO'], ['Bulgaria', 'BG'], ['Greece', 'GR'],
  ['Croatia', 'HR'], ['Slovenia', 'SI'], ['Serbia', 'RS'], ['Ukraine', 'UA'],
  ['Russia', 'RU'], ['Estonia', 'EE'], ['Latvia', 'LV'], ['Lithuania', 'LT'],
  ['Turkey', 'TR'], ['Israel', 'IL'], ['United Arab Emirates', 'AE'],
  ['Saudi Arabia', 'SA'], ['Qatar', 'QA'], ['Kuwait', 'KW'], ['Bahrain', 'BH'],
  ['Egypt', 'EG'], ['South Africa', 'ZA'], ['Nigeria', 'NG'], ['Kenya', 'KE'],
  ['Morocco', 'MA'], ['Ghana', 'GH'],
  ['China', 'CN'], ['Japan', 'JP'], ['South Korea', 'KR'], ['Taiwan', 'TW'],
  ['Hong Kong', 'HK'], ['Singapore', 'SG'], ['India', 'IN'], ['Pakistan', 'PK'],
  ['Bangladesh', 'BD'], ['Indonesia', 'ID'], ['Malaysia', 'MY'], ['Thailand', 'TH'],
  ['Vietnam', 'VN'], ['Philippines', 'PH'],
  ['Australia', 'AU'], ['New Zealand', 'NZ'],
  ['Brazil', 'BR'], ['Argentina', 'AR'], ['Chile', 'CL'], ['Colombia', 'CO'],
  ['Peru', 'PE'], ['Ecuador', 'EC'], ['Uruguay', 'UY'], ['Costa Rica', 'CR'],
  ['Panama', 'PA'],
]

function flagFromCode(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, char => String.fromCodePoint(127397 + char.charCodeAt(0)))
}

const COUNTRY_FLAGS: Record<string, string> = Object.fromEntries(
  COUNTRY_CODES.map(([name, code]) => [name, flagFromCode(code)])
)

export function getCountryFlag(region?: string): string {
  if (!region) return ''
  return COUNTRY_FLAGS[region] ?? '🏳️'
}

export const COUNTRIES = COUNTRY_CODES.map(([name]) => name).sort((a, b) => a.localeCompare(b))
