import React from 'react';
import { Share, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ReferralsScreen } from '@/features/referrals/screens/ReferralsScreen/ReferralsScreen';
import { useReferrals } from '@/features/referrals/hooks/useReferrals';

jest.mock('@/features/referrals/hooks/useReferrals', () => ({ useReferrals: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refetch = jest.fn();

const referrals = {
  referralCode: 'TEST-7Q2D',
  rewardPerReferral: { referrer: 5, referee: 10, currency: 'usd' },
  stats: { total: 3, pending: 1, rewarded: 2 },
  referrals: [
    { id: 'r1', refereeName: 'Raka Pratama', status: 'REWARDED', rewardedAt: '2026-12-09T10:00:00.000Z', createdAt: '2026-12-01T10:00:00.000Z' },
    { id: 'r2', refereeName: null, status: 'PENDING', rewardedAt: null, createdAt: '2026-12-13T10:00:00.000Z' },
  ],
};

function mockReferrals(state: Record<string, unknown> = {}) {
  (useReferrals as jest.Mock).mockReturnValue({ data: referrals, loading: false, error: null, refetch, ...state });
}

let shareSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  mockReferrals();
});

afterEach(() => {
  shareSpy.mockRestore();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('ReferralsScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the code, the reward and the stats', async () => {
    await render(<ReferralsScreen />);
    expect(screen.getByRole('header', { name: 'Refer and earn' })).toBeOnTheScreen();
    expect(screen.getByText('Your referral code')).toBeOnTheScreen();
    expect(screen.getByText('TEST-7Q2D')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Copy code' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Share' })).toBeOnTheScreen();
    expect(screen.getByText('Give $10.00, get $5.00')).toBeOnTheScreen();
    expect(screen.getByText('Total')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Your invites' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('lists each invite with its status', async () => {
    await render(<ReferralsScreen />);
    expect(screen.getByText('Raka Pratama')).toBeOnTheScreen();
    expect(screen.getByText('Invited friend')).toBeOnTheScreen();
    expect(screen.getByText('Rewarded 9 Dec 2026')).toBeOnTheScreen();
    expect(screen.getByText('Invited 13 Dec 2026')).toBeOnTheScreen();
    expect(screen.getAllByText('Rewarded').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Pending').length).toBeGreaterThanOrEqual(1);
  });

  it('centres the status chip of an invite vertically in its row', async () => {
    await render(<ReferralsScreen />);
    const chip = screen.getAllByText('Pending').at(-1)!.parent!;
    expect(StyleSheet.flatten(chip.props.style).alignSelf).toBe('center');
  });

  // Behaviour that must survive
  it('offers the bare code through the share sheet when Copy code is pressed', async () => {
    await render(<ReferralsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
    expect(shareSpy).toHaveBeenCalledWith({ message: 'TEST-7Q2D' });
  });

  it('shares the invitation text with the code and the friend reward', async () => {
    await render(<ReferralsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Share' }));
    expect(shareSpy).toHaveBeenCalledWith({
      message:
        // Not "off your first delivery": the credit is there after that one.
        'Join me on Drovery. Sign up with my referral code TEST-7Q2D, and you get $10.00 in credit once your first delivery has arrived.',
    });
  });

  // States the artboard omits
  it('shows the empty invite list', async () => {
    mockReferrals({ data: { ...referrals, referrals: [] } });
    await render(<ReferralsScreen />);
    expect(screen.getByText('No referrals yet')).toBeOnTheScreen();
    expect(screen.getByText('Share your code to start earning credit for every friend who joins.')).toBeOnTheScreen();
  });

  it('shows the load error with a Try again button', async () => {
    mockReferrals({ data: null, error: 'Network down' });
    await render(<ReferralsScreen />);
    expect(screen.getByText("Couldn't load your referrals")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows no content while loading', async () => {
    mockReferrals({ data: null, loading: true });
    await render(<ReferralsScreen />);
    expect(screen.queryByText('Your referral code')).not.toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load your referrals")).not.toBeOnTheScreen();
  });

  it('keeps the last invite clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<ReferralsScreen />);
    const scroll = screen.getByTestId('referrals-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
