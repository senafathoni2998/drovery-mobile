import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { profileApi } from '@/features/profile/services/profileApi';

/** Tells the server which language to write notifications and mails in: that of the app. */
export function LanguageSync() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const known = user?.locale;

  useEffect(() => {
    // Best-effort. The next start tries again.
    if (known && known !== language) profileApi.updateMe({ locale: language }).catch(() => undefined);
  }, [known, language]);

  return null;
}
