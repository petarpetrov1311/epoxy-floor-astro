// Cookie consent configuration shared by the layout, the banner and build checks.
// Bump CONSENT_VERSION whenever the categories or the cookie policy change
// materially: visitors with an older value will be asked again.
export const CONSENT_COOKIE = 'efl_consent';
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365; // 12 months

// Public build-time value. The Measurement ID is not a secret; it is visible in
// the page source as soon as GA4 is loaded. Leave it empty to disable GA4.
const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
export const GA_MEASUREMENT_ID = String(
  env.PUBLIC_GA_MEASUREMENT_ID ||
  (typeof process !== 'undefined' ? process.env.PUBLIC_GA_MEASUREMENT_ID : '') ||
  ''
).trim();
