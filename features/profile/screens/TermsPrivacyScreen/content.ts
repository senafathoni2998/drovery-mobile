import { t } from '@/i18n';
import data from './legal-content.json';

export type LegalSection = { title: string; body: string };

/**
 * Single source of truth for the legal copy. The screen renders it, and
 * scripts/build-legal-html.mjs renders the same JSON into the public site, so
 * the app and the published policy cannot drift apart.
 */
export const TERMS_SECTIONS: LegalSection[] = data.terms;
export const PRIVACY_SECTIONS: LegalSection[] = data.privacy;
export const LEGAL_META = data.meta;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Formats an ISO date (YYYY-MM-DD, as stored in LEGAL_META.effectiveDate)
 * for display, e.g. "25 August 2026". Parses the parts manually rather than
 * via `Date` to avoid timezone-shift bugs. Kept here, next to the data, so
 * both the screen and (if it ever needs to) the site generator can use it.
 */
export function formatEffectiveDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const monthName = MONTH_NAMES[month - 1] ?? '';
  return `${day} ${t(monthName)} ${year}`.trim();
}
