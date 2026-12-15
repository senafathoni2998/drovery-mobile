import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { NotificationSettingsScreen } from '@/features/notifications/screens/NotificationSettingsScreen/NotificationSettingsScreen';
import { useNotificationPreferences } from '@/features/notifications/hooks/useNotificationPreferences';

jest.mock('@/features/notifications/hooks/useNotificationPreferences', () => ({
  useNotificationPreferences: jest.fn(),
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const update = jest.fn();

function mockPrefs(state: Partial<{ data: unknown; loading: boolean; error: string | null }> = {}) {
  (useNotificationPreferences as jest.Mock).mockReturnValue({
    data: { pushEnabled: true, deliveryUpdates: true, promotions: false },
    loading: false,
    error: null,
    refetch: jest.fn(),
    update,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  update.mockResolvedValue(undefined);
  mockPrefs();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('NotificationSettingsScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, each setting with its description and a named switch', async () => {
    await render(<NotificationSettingsScreen />);
    expect(screen.getByRole('header', { name: 'Notification settings' })).toBeOnTheScreen();
    expect(screen.getByText('Allow Drovery to send push alerts to this device')).toBeOnTheScreen();
    expect(screen.getByText('Status changes, handoff, and arrival alerts')).toBeOnTheScreen();
    expect(screen.getByText('Discounts, referral rewards, and news')).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Push notifications' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Delivery updates' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Promotions and offers' })).not.toBeChecked();
    expect(screen.getByText('Changes are saved right away.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  // Behaviour that must survive
  it('saves a switch that is turned on', async () => {
    await render(<NotificationSettingsScreen />);
    await fireEvent.press(screen.getByRole('switch', { name: 'Promotions and offers' }));
    expect(update).toHaveBeenCalledWith({ promotions: true });
  });

  it('saves a switch that is turned off', async () => {
    await render(<NotificationSettingsScreen />);
    await fireEvent.press(screen.getByRole('switch', { name: 'Push notifications' }));
    expect(update).toHaveBeenCalledWith({ pushEnabled: false });
  });

  it('tells the owner when saving fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    update.mockRejectedValue(new Error('Offline'));
    await render(<NotificationSettingsScreen />);
    await fireEvent.press(screen.getByRole('switch', { name: 'Delivery updates' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn't save", 'Offline'));
    alert.mockRestore();
  });

  // States the artboard omits
  it('shows the load error instead of the switches', async () => {
    mockPrefs({ data: null, error: 'Network down' });
    await render(<NotificationSettingsScreen />);
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).not.toBeOnTheScreen();
  });

  it('shows a spinner while loading, without the switches', async () => {
    mockPrefs({ data: null, loading: true });
    await render(<NotificationSettingsScreen />);
    expect(screen.queryByRole('switch')).not.toBeOnTheScreen();
    expect(screen.queryByText('Changes are saved right away.')).not.toBeOnTheScreen();
  });

  it('keeps the last row clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<NotificationSettingsScreen />);
    const scroll = screen.getByTestId('notification-settings-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
