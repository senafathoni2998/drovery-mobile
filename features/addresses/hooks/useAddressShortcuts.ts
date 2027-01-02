import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { addressApi } from '@/features/addresses/services/addressApi';
import { t } from '@/i18n';

/** An address that can be filled in with one tap. */
export interface AddressShortcut {
  label: string;
  address: string;
  icon: 'bookmark-outline' | 'person-outline' | 'time-outline';
}

const MOST_RECENT = 4;

/**
 * The addresses this customer is likely to need: the saved ones, the one of the profile, and the
 * ones used lately. Each once. Empty until they are there, and when they cannot be loaded: they
 * only save typing.
 */
export function useAddressShortcuts(): AddressShortcut[] {
  const { user } = useAuth();
  const own = user?.address;
  const [shortcuts, setShortcuts] = useState<AddressShortcut[]>([]);

  useEffect(() => {
    let left = false;
    Promise.all([addressApi.list(), addressApi.getRecent()].map((list) => list.catch(() => []))).then(
      ([saved, recent]) => {
        if (left) return;
        const all: AddressShortcut[] = [
          ...(saved as Awaited<ReturnType<typeof addressApi.list>>).map(
            ({ label, address }) => ({ label, address, icon: 'bookmark-outline' }) as const,
          ),
          ...(own ? [{ label: t('My address'), address: own, icon: 'person-outline' } as const] : []),
          ...recent
            .slice(0, MOST_RECENT)
            .map(({ address }) => ({ label: address, address, icon: 'time-outline' }) as const),
        ];
        setShortcuts(all.filter((one, i) => all.findIndex((other) => other.address === one.address) === i));
      },
    );
    return () => {
      left = true;
    };
  }, [own]);

  return shortcuts;
}
