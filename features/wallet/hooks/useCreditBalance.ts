import { useEffect, useState } from 'react';
import { walletApi } from '@/features/wallet/services/walletApi';

/** The credits this customer can pay with, in dollars. Zero while that is not known. */
export function useCreditBalance(): number {
  const [balance, setBalance] = useState(0);

  useEffect(() => {
    let left = false;
    walletApi
      .getWallet(1, 1)
      .then((wallet) => {
        if (!left) setBalance(wallet.balance);
      })
      .catch(() => {});
    return () => {
      left = true;
    };
  }, []);

  return balance;
}
