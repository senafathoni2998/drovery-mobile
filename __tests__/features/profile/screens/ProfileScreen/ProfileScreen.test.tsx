import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen/ProfileScreen';
import { useAuth } from '@/contexts/AuthContext';
import { useUserStats } from '@/features/profile/hooks/useUserStats';

jest.mock('expo-constants', () => ({ expoConfig: { version: '9.8.7' } }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
const mockChoose = jest.fn();
jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'en', choose: mockChoose }),
}));
jest.mock('@/features/profile/hooks/useUserStats', () => ({ useUserStats: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const logout = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useAuth as jest.Mock).mockReturnValue({
    user: { name: 'Mika Ratna', email: 'mika.ratna@example.com' },
    logout,
  });
  (useUserStats as jest.Mock).mockReturnValue({ data: { total: 24, active: 4, completed: 20 } });
  logout.mockResolvedValue(undefined);
});

describe('ProfileScreen', () => {
  // What the restyle introduces
  it('shows who is signed in, with initials in the avatar', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByRole('header', { name: 'Mika Ratna' })).toBeOnTheScreen();
    expect(screen.getByText('mika.ratna@example.com')).toBeOnTheScreen();
    // The avatar is decoration: screen readers skip it.
    expect(screen.getByText('MR', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('has a named edit button next to the name', async () => {
    await render(<ProfileScreen />);
    // The header button and the first menu row share the name; the header comes first.
    const [headerButton] = screen.getAllByRole('button', { name: 'Edit profile' });
    await fireEvent.press(headerButton);
    expect(router.push).toHaveBeenCalledWith('/edit-profile');
  });

  it('lets the customer choose the language, each under its own name', async () => {
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Language/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Bahasa Indonesia' }));
    expect(mockChoose).toHaveBeenCalledWith('id');
    // And the choice is away.
    expect(screen.queryByRole('button', { name: 'Bahasa Indonesia' })).toBeNull();
  });

  it('groups the menu under the design headings', async () => {
    await render(<ProfileScreen />);
    for (const name of ['Account settings', 'Wallet and rewards', 'Deliveries', 'Support']) {
      expect(screen.getByRole('header', { name })).toBeOnTheScreen();
    }
    for (const name of [
      'Payment methods',
      'Saved addresses',
      'Notification settings',
      'Wallet and credits',
      'Refer and earn',
      'Favorites',
      'Recurring deliveries',
      'My tickets',
      'Help and support',
      'Terms and privacy',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('shows the statistics the hook returns', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByText('24')).toBeOnTheScreen();
    expect(screen.getByText('Total orders')).toBeOnTheScreen();
    expect(screen.getByText('20')).toBeOnTheScreen();
    expect(screen.getByText('Completed')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it.each([
    ['Change password', '/change-password'],
    ['Delete account', '/delete-account'],
    ['Payment methods', '/payment-methods'],
    ['Saved addresses', '/addresses'],
    ['Notification settings', '/notification-settings'],
    ['Wallet and credits', '/wallet'],
    ['Refer and earn', '/referrals'],
    ['Favorites', '/favorites'],
    ['Recurring deliveries', '/recurring-deliveries'],
    ['My tickets', '/support-tickets'],
    ['Help and support', '/help-support'],
    ['Terms and privacy', '/terms-privacy'],
  ])('opens %s', async (name, path) => {
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(router.push).toHaveBeenCalledWith(path);
  });

  it('opens the profile editor from the first menu row too', async () => {
    await render(<ProfileScreen />);
    const rows = screen.getAllByRole('button', { name: 'Edit profile' });
    await fireEvent.press(rows[rows.length - 1]);
    expect(router.push).toHaveBeenCalledWith('/edit-profile');
  });

  it('asks before it logs out, and leaves navigation to the auth gate', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
    expect(logout).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find(({ text }) => text === 'Log out')?.onPress?.();
    alert.mockRestore();
    expect(logout).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('shows the app version', async () => {
    await render(<ProfileScreen />);
    // Of this build, and not a number that somebody has to remember to change.
    expect(screen.getByText('Drovery v9.8.7')).toBeOnTheScreen();
  });

  // States the artboard omits
  it('falls back to "User" and zero statistics before anything is loaded', async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, logout });
    (useUserStats as jest.Mock).mockReturnValue({ data: { total: 0, active: 0, completed: 0 } });
    await render(<ProfileScreen />);
    expect(screen.getByRole('header', { name: 'User' })).toBeOnTheScreen();
    expect(screen.getAllByText('0')).toHaveLength(2);
  });

  it('does not say zero deliveries when it does not know', async () => {
    (useUserStats as jest.Mock).mockReturnValue({ data: undefined, error: 'No connection' });
    await render(<ProfileScreen />);
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.getAllByLabelText('Not known')).toHaveLength(2);
  });
});
