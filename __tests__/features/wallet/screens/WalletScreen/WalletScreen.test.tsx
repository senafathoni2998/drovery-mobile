import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { WalletScreen } from '@/features/wallet/screens/WalletScreen/WalletScreen';
import { useWallet } from '@/features/wallet/hooks/useWallet';

jest.mock('@/features/wallet/hooks/useWallet', () => ({ useWallet: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const loadMore = jest.fn();

const recent = new Date(Date.now() - 5 * 60000).toISOString();
const credit = { id: 't1', type: 'CREDIT', reason: 'REFERRAL_REWARD', amount: 5, balanceAfter: 12.5, createdAt: recent };
const debit = { id: 't2', type: 'DEBIT', reason: 'CHECKOUT_SPEND', amount: 7.5, balanceAfter: 5, createdAt: recent };

function mockWallet(state: Record<string, unknown> = {}) {
  (useWallet as jest.Mock).mockReturnValue({
    balance: 12.5,
    currency: 'usd',
    transactions: [credit, debit],
    loading: false,
    loadingMore: false,
    error: null,
    refetch: jest.fn(),
    loadMore,
    hasMore: false,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  mockWallet();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('WalletScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the balance panel and the transactions', async () => {
    await render(<WalletScreen />);
    expect(screen.getByRole('header', { name: 'Wallet' })).toBeOnTheScreen();
    expect(screen.getByText('Available credits')).toBeOnTheScreen();
    expect(screen.getByText('12.50')).toBeOnTheScreen();
    expect(screen.getByText('USD')).toBeOnTheScreen();
    expect(screen.getByText('Credits are applied automatically at checkout.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Transactions' })).toBeOnTheScreen();
    expect(screen.getByText('Referral reward')).toBeOnTheScreen();
    expect(screen.getByText('Delivery payment')).toBeOnTheScreen();
    expect(screen.getByText('+5.00 USD')).toBeOnTheScreen();
    expect(screen.getByText('−7.50 USD')).toBeOnTheScreen();
    expect(screen.getByText('Bal 5.00 USD')).toBeOnTheScreen();
    expect(screen.getByText("That’s everything")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  // Behaviour that must survive
  it('loads the next page when the list is scrolled near its end', async () => {
    mockWallet({ hasMore: true });
    await render(<WalletScreen />);
    await fireEvent.scroll(screen.getByTestId('wallet-scroll'), {
      nativeEvent: {
        contentOffset: { y: 400 },
        contentSize: { height: 1000 },
        layoutMeasurement: { height: 600 },
      },
    });
    expect(loadMore).toHaveBeenCalledTimes(1);
  });

  it('does not ask for more while the list is far from its end', async () => {
    mockWallet({ hasMore: true });
    await render(<WalletScreen />);
    await fireEvent.scroll(screen.getByTestId('wallet-scroll'), {
      nativeEvent: {
        contentOffset: { y: 0 },
        contentSize: { height: 2000 },
        layoutMeasurement: { height: 600 },
      },
    });
    expect(loadMore).not.toHaveBeenCalled();
  });

  // States the artboard omits
  it('shows a spinner while loading, without the list', async () => {
    mockWallet({ loading: true, transactions: [] });
    await render(<WalletScreen />);
    expect(screen.queryByText('No transactions yet')).not.toBeOnTheScreen();
    expect(screen.queryByText("That’s everything")).not.toBeOnTheScreen();
  });

  it('shows the error with its message', async () => {
    mockWallet({ error: 'Network down', transactions: [] });
    await render(<WalletScreen />);
    expect(screen.getByText('Couldn’t load wallet')).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
  });

  it('shows the empty state', async () => {
    mockWallet({ transactions: [] });
    await render(<WalletScreen />);
    expect(screen.getByText('No transactions yet')).toBeOnTheScreen();
    expect(screen.getByText('Your credit activity will appear here')).toBeOnTheScreen();
  });

  it('keeps the last transaction clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<WalletScreen />);
    const scroll = screen.getByTestId('wallet-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
