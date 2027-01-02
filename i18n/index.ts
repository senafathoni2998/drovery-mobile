import { id } from './id';

export type Language = 'en' | 'id';

/** How each language calls itself, for choosing one. */
export const LANGUAGES: Record<Language, string> = { en: 'English', id: 'Bahasa Indonesia' };

let language: Language = 'en';
export const currentLanguage = (): Language => language;
/** For LanguageProvider, which draws the app again after it. */
export const setLanguage = (next: Language): void => {
  language = next;
};

/** For Intl: dates and numbers are written in the language of the app, and not in that of the phone. */
export const localeTag = (): string | undefined => (language === 'id' ? 'id-ID' : undefined);

/** "1.5", or "1,5" in Indonesian. */
const numberText = (value: number): string => value.toLocaleString(localeTag() ?? 'en-US');

/**
 * A text in the language of the app. The English one is the key, so that a screen can be read
 * where it is written, and a text without a translation is shown in English. What goes in
 * between has a name: t("Step {step} of {count}", { step: 2, count: 5 }). A number is written as
 * in that language. Give a year as a string, or it gets a comma.
 *
 * It looks the text up when it is called. A constant in a module is made only once, before the
 * language is known, so it has to ask each time: `get title() { return t("Home"); }`.
 */
export function t(text: string, values: Record<string, string | number> = {}): string {
  const said = language === 'id' ? (id[text] ?? text) : text;
  return said.replace(/\{(\w+)\}/g, (hole, name: string) => {
    const value = values[name];
    return typeof value === 'number' ? numberText(value) : (value ?? hole);
  });
}
