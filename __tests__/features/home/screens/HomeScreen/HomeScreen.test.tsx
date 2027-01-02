import React from 'react';
import { BackHandler, StyleSheet, ToastAndroid } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useInView } from '@/hooks/useInView';
import { HomeScreen } from '@/features/home/screens/HomeScreen/HomeScreen';
import { useActiveDeliveries } from '@/features/home/hooks/useActiveDeliveries';
import { useRecentDeliveries } from '@/features/home/hooks/useRecentDeliveries';
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount';
import { useAuth } from '@/contexts/AuthContext';
import { toWireDate } from '@/features/delivery/utils/pickupDateTime';

jest.mock('@/features/home/hooks/useActiveDeliveries', () => ({ useActiveDeliveries: jest.fn() }));
jest.mock('@/features/home/hooks/useRecentDeliveries', () => ({ useRecentDeliveries: jest.fn() }));
jest.mock('@/features/notifications/hooks/useUnreadCount', () => ({ useUnreadCount: jest.fn() }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/hooks/useInView', () => ({ useInView: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refetch = jest.fn();

const current = {
  id: 'uuid-1',
  trackingId: 'A3F9C1B2',
  status: 'IN_TRANSIT',
  packages: 'Aspirin (Healthcare)',
  receiver: 'Moko Diska',
  fromAddress: 'Jl. Padjajaran Raya No. 21',
  toAddress: 'Jl. Otto Iskandar Dinata No. 21',
  pickupDate: `${toWireDate(new Date())}T00:00:00.000Z`,
  pickupTime: '11:00',
  updatedAt: '2026-12-15T08:00:00.000Z',
};
const second = {
  ...current,
  id: 'uuid-2',
  trackingId: '7D20E4A9',
  status: 'DRONE_ASSIGNED',
  packages: 'Bento lunch (Food)',
  receiver: 'Dewi Larasati',
  pickupTime: '12:30',
};
const done = {
  ...current,
  id: 'uuid-3',
  trackingId: '5E0A91D3',
  status: 'DELIVERED',
  packages: 'Vitamin C (Healthcare)',
};

function load(active: unknown[], recent: unknown[] = [], unread = 0) {
  (useActiveDeliveries as jest.Mock).mockReturnValue({ data: active, refetch });
  (useRecentDeliveries as jest.Mock).mockReturnValue({ data: recent, refetch });
  (useUnreadCount as jest.Mock).mockReturnValue({ count: unread });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useInView as jest.Mock).mockReturnValue(true);
  (useAuth as jest.Mock).mockReturnValue({
    user: { name: 'Mika Ratna', email: 'mika.ratna@example.com', emailVerified: true },
    isAuthenticated: true,
  });
  load([current, second], [done], 2);
});

describe('HomeScreen', () => {
  // What the restyle introduces
  it('greets the user by name and counts the active deliveries', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Good day,')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Mika Ratna' })).toBeOnTheScreen();
    expect(screen.getByText('2 active deliveries')).toBeOnTheScreen();
  });

  it('shows the first active delivery as the current delivery', async () => {
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Current delivery' })).toBeOnTheScreen();
    expect(screen.getByText('In Transit')).toBeOnTheScreen();
    expect(screen.getByText('ID A3F9C1B2')).toBeOnTheScreen();
    expect(screen.getByText(/^11:00/)).toBeOnTheScreen();
    expect(screen.getByText('Aspirin (Healthcare)')).toBeOnTheScreen();
    expect(screen.getByText('Moko Diska')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Padjajaran Raya No. 21')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Otto Iskandar Dinata No. 21')).toBeOnTheScreen();
  });

  it('calls the pickup time a pickup time: the list comes without an arrival', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Pickup')).toBeOnTheScreen();
    expect(screen.getByText('Pickup 12:30 PM')).toBeOnTheScreen();
    expect(screen.queryByText(/ETA|Arrives/)).not.toBeOnTheScreen();
  });

  it('shows the arrival when the list does bring one', async () => {
    const eta = new Date();
    eta.setHours(13, 5, 0, 0);
    load([{ ...current, tracking: { eta: eta.toISOString() } }]);
    await render(<HomeScreen />);
    expect(screen.getByText('Arrives by')).toBeOnTheScreen();
    expect(screen.getByText(/^01:05/)).toBeOnTheScreen();
  });

  it('joins From and To with the shared dotted line, which forces no height', async () => {
    await render(<HomeScreen />);
    const line = screen.getByTestId('route-connector', { includeHiddenElements: true });
    expect(StyleSheet.flatten(line.props.style).height).toBeUndefined();
  });

  it('keeps the greeting and the name clear of the notification bell', async () => {
    await render(<HomeScreen />);
    const greeting = screen.getByText('Good day,');
    const name = screen.getByRole('header', { name: 'Mika Ratna' });
    // Both lines run beside the bell, and one that reaches under it takes its taps.
    // The bell is 44 wide and 16 from the edge; the header pads 16 already.
    for (const line of [greeting, name]) {
      expect(StyleSheet.flatten(line.props.style).marginRight).toBeGreaterThanOrEqual(44);
    }
    expect(name).toHaveProp('numberOfLines', 1);
  });

  it('opens the tracking map and the detail of the current delivery', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Track on map' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/track-on-map', params: { id: 'uuid-1' } });
    await fireEvent.press(screen.getByRole('button', { name: 'View details' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'uuid-1' } });
  });

  describe('when a drone has arrived', () => {
    const arrived = { ...second, status: 'AWAITING_HANDOFF' };

    it('asks for the code', async () => {
      load([arrived]);
      await render(<HomeScreen />);
      expect(screen.getByText('Arrived')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'View details' })).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: 'Enter code' }));
      expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'uuid-2' } });
    });

    it('puts that delivery first, also when it is not the newest', async () => {
      load([current, arrived]);
      await render(<HomeScreen />);
      expect(screen.getByText('ID 7D20E4A9')).toBeOnTheScreen(); // in the panel
      expect(screen.getByRole('button', { name: /Aspirin/ })).toBeOnTheScreen(); // in the list
    });
  });

  describe('while Home is open', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());
    const active = jest.fn();
    const open = async (deliveries: unknown[]) => {
      load(deliveries);
      (useActiveDeliveries as jest.Mock).mockReturnValue({ data: deliveries, refetch: active });
      const view = await render(<HomeScreen />);
      active.mockClear();
      return view;
    };

    it('notices that a drone has arrived', async () => {
      await open([current]);
      jest.advanceTimersByTime(10_000);
      expect(active).toHaveBeenCalledTimes(1);
      jest.advanceTimersByTime(10_000);
      expect(active).toHaveBeenCalledTimes(2);
    });

    it('does not keep asking when nothing is on its way', async () => {
      await open([]);
      jest.advanceTimersByTime(60_000);
      expect(active).not.toHaveBeenCalled();
    });

    it('stops out of view, and asks at once when it is back', async () => {
      const view = await open([current]);
      (useInView as jest.Mock).mockReturnValue(false);
      await view.rerender(<HomeScreen />);
      jest.advanceTimersByTime(60_000);
      expect(active).not.toHaveBeenCalled();

      (useInView as jest.Mock).mockReturnValue(true);
      await view.rerender(<HomeScreen />);
      expect(active).toHaveBeenCalledTimes(1);
    });
  });

  it('names the notifications button with the unread count', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Notifications, 2 unread' }));
    expect(router.push).toHaveBeenCalledWith('/notifications');
  });

  it('labels the four quick actions with the design wording', async () => {
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Quick actions' })).toBeOnTheScreen();
    for (const name of ['New delivery', 'Load or unload', 'Track package', 'Price estimate']) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  // Behaviour that must survive
  it('sends each quick action to its screen', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'New delivery' }));
    expect(router.push).toHaveBeenLastCalledWith('/create-delivery');
    await fireEvent.press(screen.getByRole('button', { name: 'Track package' }));
    expect(router.push).toHaveBeenLastCalledWith('/track-package');
    await fireEvent.press(screen.getByRole('button', { name: 'Price estimate' }));
    expect(router.push).toHaveBeenLastCalledWith('/price-estimation');
  });

  it('lets the user choose a package workflow', async () => {
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load or unload' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Unload package/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/workflow',
      params: { workflowId: 'unload_package' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Load or unload' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Load package/ }));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/workflow',
      params: { workflowId: 'load_package' },
    });
  });

  it('lists the other active deliveries and opens one', async () => {
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Active deliveries' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Bento lunch/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'uuid-2' } });
    await fireEvent.press(screen.getByRole('button', { name: 'View all' }));
    expect(router.push).toHaveBeenLastCalledWith('/orders?tab=current');
  });

  it('lists recent deliveries and links to the history', async () => {
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Recent deliveries' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Vitamin C/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'uuid-3' } });
    await fireEvent.press(screen.getByRole('button', { name: 'See history' }));
    expect(router.push).toHaveBeenLastCalledWith('/orders?tab=completed');
  });

  it('keeps the email verification banner under the greeting', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { name: 'Mika Ratna', email: 'mika.ratna@example.com', emailVerified: false },
      isAuthenticated: true,
    });
    await render(<HomeScreen />);
    expect(screen.getByText('Verify your email')).toBeOnTheScreen();
  });

  it('asks twice before leaving the app with the back button', async () => {
    const remove = jest.fn();
    const add = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove });
    const exit = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined as never);
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    await render(<HomeScreen />);
    // The screen registers its handler through useFocusEffect, which the mock does not run.
    for (const [callback] of (useFocusEffect as jest.Mock).mock.calls) callback();
    const handler = add.mock.calls[0][1] as () => boolean;
    expect(handler()).toBe(true);
    expect(toast).toHaveBeenCalledWith('Press back again to exit', ToastAndroid.SHORT);
    expect(exit).not.toHaveBeenCalled();
    expect(handler()).toBe(true);
    expect(exit).toHaveBeenCalledTimes(1);
    add.mockRestore();
    exit.mockRestore();
    toast.mockRestore();
  });

  // States the artboard omits
  it('leaves out the current delivery when nothing is active', async () => {
    load([], [done], 0);
    await render(<HomeScreen />);
    expect(screen.queryByRole('header', { name: 'Current delivery' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Track on map' })).not.toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Quick actions' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Active deliveries' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'View all' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeOnTheScreen();
  });

  it('leaves out the active deliveries list when the only active delivery is in the panel', async () => {
    load([current], [done], 0);
    await render(<HomeScreen />);
    expect(screen.getByRole('header', { name: 'Current delivery' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Active deliveries' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'View all' })).not.toBeOnTheScreen();
  });

  it('leaves out the recent deliveries heading and its link when there are none', async () => {
    load([current], [], 0);
    await render(<HomeScreen />);
    expect(screen.queryByRole('header', { name: 'Recent deliveries' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'See history' })).not.toBeOnTheScreen();
  });

  it('draws the section links as flush text buttons, the shared Button', async () => {
    await render(<HomeScreen />);
    const link = screen.getByRole('button', { name: 'See history' });
    expect(link).toHaveStyle({ minHeight: 44, paddingHorizontal: 0, backgroundColor: 'transparent' });
  });

  it('shows "Pending" when the current delivery has no pickup time yet', async () => {
    load([{ ...current, pickupTime: '' }]);
    await render(<HomeScreen />);
    expect(screen.getByText('Pending')).toBeOnTheScreen();
  });

  it('caps the unread count at 9+', async () => {
    load([current], [], 14);
    await render(<HomeScreen />);
    expect(screen.getByRole('button', { name: 'Notifications, 9+ unread' })).toBeOnTheScreen();
  });
});
