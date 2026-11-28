/**
 * Country list with default time zones for auto-selection in the enquiry form.
 */
export const COUNTRIES = [
  { name: 'United Arab Emirates (UAE)', timezone: 'GST (Dubai / Abu Dhabi, UTC+4)', dial: '+971' },
  { name: 'India', timezone: 'IST (India Standard Time, UTC+5:30)', dial: '+91' },
  { name: 'United Kingdom', timezone: 'GMT / BST (London, UTC+0/+1)', dial: '+44' },
  { name: 'United States', timezone: 'EST (New York, UTC-5) / PST (UTC-8)', dial: '+1' },
  { name: 'Saudi Arabia', timezone: 'AST (Riyadh, UTC+3)', dial: '+966' },
  { name: 'Qatar', timezone: 'AST (Doha, UTC+3)', dial: '+974' },
  { name: 'Singapore', timezone: 'SGT (Singapore, UTC+8)', dial: '+65' },
  { name: 'Australia', timezone: 'AEST (Sydney / Melbourne, UTC+10)', dial: '+61' },
  { name: 'Canada', timezone: 'EST (Toronto, UTC-5) / PST (UTC-8)', dial: '+1' },
  { name: 'New Zealand', timezone: 'NZST (Auckland, UTC+12)', dial: '+64' },
  { name: 'Kuwait', timezone: 'AST (Kuwait City, UTC+3)', dial: '+965' },
  { name: 'Oman', timezone: 'GST (Muscat, UTC+4)', dial: '+968' },
  { name: 'Bahrain', timezone: 'AST (Manama, UTC+3)', dial: '+973' },
  { name: 'Malaysia', timezone: 'MYT (Kuala Lumpur, UTC+8)', dial: '+60' },
  { name: 'Germany', timezone: 'CET (Berlin, UTC+1)', dial: '+49' },
  { name: 'France', timezone: 'CET (Paris, UTC+1)', dial: '+33' },
  { name: 'Netherlands', timezone: 'CET (Amsterdam, UTC+1)', dial: '+31' },
  { name: 'Switzerland', timezone: 'CET (Zurich, UTC+1)', dial: '+41' },
  { name: 'Spain', timezone: 'CET (Madrid, UTC+1)', dial: '+34' },
  { name: 'Italy', timezone: 'CET (Rome, UTC+1)', dial: '+39' },
  { name: 'Ireland', timezone: 'GMT / IST (Dublin, UTC+0/+1)', dial: '+353' },
  { name: 'Sweden', timezone: 'CET (Stockholm, UTC+1)', dial: '+46' },
  { name: 'Norway', timezone: 'CET (Oslo, UTC+1)', dial: '+47' },
  { name: 'Denmark', timezone: 'CET (Copenhagen, UTC+1)', dial: '+45' },
  { name: 'Belgium', timezone: 'CET (Brussels, UTC+1)', dial: '+32' },
  { name: 'Austria', timezone: 'CET (Vienna, UTC+1)', dial: '+43' },
  { name: 'Poland', timezone: 'CET (Warsaw, UTC+1)', dial: '+48' },
  { name: 'Portugal', timezone: 'WET (Lisbon, UTC+0)', dial: '+351' },
  { name: 'Hong Kong', timezone: 'HKT (Hong Kong, UTC+8)', dial: '+852' },
  { name: 'Japan', timezone: 'JST (Tokyo, UTC+9)', dial: '+81' },
  { name: 'South Korea', timezone: 'KST (Seoul, UTC+9)', dial: '+82' },
  { name: 'Indonesia', timezone: 'WIB (Jakarta, UTC+7)', dial: '+62' },
  { name: 'Thailand', timezone: 'ICT (Bangkok, UTC+7)', dial: '+66' },
  { name: 'Philippines', timezone: 'PHT (Manila, UTC+8)', dial: '+63' },
  { name: 'Vietnam', timezone: 'ICT (Ho Chi Minh, UTC+7)', dial: '+84' },
  { name: 'Sri Lanka', timezone: 'SLST (Colombo, UTC+5:30)', dial: '+94' },
  { name: 'Nepal', timezone: 'NPT (Kathmandu, UTC+5:45)', dial: '+977' },
  { name: 'Bangladesh', timezone: 'BST (Dhaka, UTC+6)', dial: '+880' },
  { name: 'South Africa', timezone: 'SAST (Johannesburg, UTC+2)', dial: '+27' },
  { name: 'Kenya', timezone: 'EAT (Nairobi, UTC+3)', dial: '+254' },
  { name: 'Nigeria', timezone: 'WAT (Lagos, UTC+1)', dial: '+234' },
  { name: 'Egypt', timezone: 'EET (Cairo, UTC+2)', dial: '+20' },
  { name: 'Morocco', timezone: 'WET (Casablanca, UTC+1)', dial: '+212' },
  { name: 'Brazil', timezone: 'BRT (São Paulo, UTC-3)', dial: '+55' },
  { name: 'Mexico', timezone: 'CST (Mexico City, UTC-6)', dial: '+52' },
  { name: 'Turkey', timezone: 'TRT (Istanbul, UTC+3)', dial: '+90' }
];

/**
 * Finds matching countries for a search query.
 * @param {string} query
 */
export function filterCountries(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return COUNTRIES;
  return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q));
}

/**
 * Returns the default timezone string for an exact or partial country name match.
 * @param {string} countryName
 */
export function getTimeZoneForCountry(countryName) {
  const q = (countryName || '').trim().toLowerCase();
  if (!q) return '';
  const exact = COUNTRIES.find((c) => c.name.toLowerCase() === q);
  if (exact) return exact.timezone;
  const starts = COUNTRIES.find((c) => c.name.toLowerCase().startsWith(q));
  return starts ? starts.timezone : '';
}
