import { act, renderHook } from '@testing-library/react-native';
import { useWallet } from '@/features/wallet/hooks/useWallet';
import { walletApi } from '@/features/wallet/services/walletApi';

jest.mock('@/features/wallet/services/walletApi', () => ({ walletApi: { getWallet: jest.fn() } }));
const getWallet = walletApi.getWallet as jest.Mock;

const entries = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ id: `t-${from + i}` }));

beforeEach(() => getWallet.mockReset());

describe('useWallet', () => {
  it('has the balance and the history, page by page', async () => {
    getWallet
      .mockResolvedValueOnce({ balance: 0, currency: 'usd', transactions: entries(1, 20), total: 21 })
      .mockResolvedValueOnce({ balance: 0, currency: 'usd', transactions: entries(21, 21), total: 21 });
    const { result } = await renderHook(() => useWallet());
    // Zero is a balance. Only "not known" is null.
    expect(result.current).toMatchObject({ balance: 0, currency: 'usd', hasMore: true });
    await act(() => result.current.loadMore());
    expect(getWallet.mock.calls).toEqual([[1, 20], [2, 20]]);
    expect(result.current.transactions).toHaveLength(21);
    expect(result.current.hasMore).toBe(false);
  });

  it('does not claim zero when it could not be loaded', async () => {
    getWallet.mockRejectedValue(new Error('No connection'));
    const { result } = await renderHook(() => useWallet());
    expect(result.current).toMatchObject({ balance: null, transactions: [], error: 'No connection' });
  });
});
