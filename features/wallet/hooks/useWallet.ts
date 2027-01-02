import { walletApi } from '@/features/wallet/services/walletApi';
import { usePages } from '@/hooks/usePages';

const PAGE_SIZE = 20;

/** The balance and its history. `balance` is null while it is not known, which is not zero. */
export function useWallet() {
  const { first, items, total: _, ...pages } = usePages(async (page) => {
    const wallet = await walletApi.getWallet(page, PAGE_SIZE);
    return { ...wallet, items: wallet.transactions };
  }, PAGE_SIZE);
  return {
    ...pages,
    balance: first?.balance ?? null,
    currency: first?.currency ?? 'usd',
    transactions: items,
  };
}
