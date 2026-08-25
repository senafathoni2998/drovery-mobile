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
