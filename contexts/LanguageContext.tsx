import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, setLanguage, type Language } from '@/i18n';

const KEY = 'drovery_language';

interface LanguageValue {
  language: Language;
  choose: (next: Language) => void;
}

const LanguageContext = createContext<LanguageValue | null>(null);

/** The one that the phone is set to, as far as the app speaks it. Old Androids call it "in". */
function phoneLanguage(): Language {
  const tag = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
  return /^(id|in)\b/i.test(tag) ? 'id' : 'en';
}

/** What was chosen in the app before, or else the language of the phone. */
async function firstLanguage(): Promise<Language> {
  try {
    const saved = await SecureStore.getItemAsync(KEY);
    if (saved && saved in LANGUAGES) return saved as Language;
  } catch {
    // Then it is as if nothing was chosen.
  }
  return phoneLanguage();
}

async function remember(next: Language): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, next);
  } catch {
    // The app speaks the language of the phone the next time.
  }
}

/**
 * Knows the language before anything is drawn. A text asks for the language when it is drawn (see
 * t), so the whole app is drawn from the start when another one is chosen.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setChosen] = useState<Language | null>(null);

  const use = useCallback((next: Language) => {
    setLanguage(next);
    setChosen(next);
  }, []);
  useEffect(() => {
    void firstLanguage().then(use);
  }, [use]);

  const choose = useCallback(
    (next: Language) => {
      use(next);
      void remember(next);
    },
    [use],
  );

  const value = useMemo(() => (language ? { language, choose } : null), [language, choose]);
  if (!value) return null;
  return (
    <LanguageContext.Provider value={value}>
      <React.Fragment key={language}>{children}</React.Fragment>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used within a LanguageProvider');
  return value;
}
