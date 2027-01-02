import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { NotificationScreen } from '@/features/notifications/screens/NotificationScreen/NotificationScreen';
import { useNotifications } from '@/features/notifications/hooks/useNotifications';

jest.mock('@/features/notifications/hooks/useNotifications', () => ({ useNotifications: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const actions = { refetch: jest.fn(), markAsRead: jest.fn(), markAllAsRead: jest.fn() };

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const daysAgo = (d: number) => minutesAgo(d * 24 * 60);

const unread = {
  id: 'n1',
  title: 'Drone is on the way',
  body: 'Aspirin (Healthcare) is in transit and arrives by 11:00 AM.',
  read: false,
  createdAt: minutesAgo(5),
};
const unreadToo = { ...unread, id: 'n2', title: 'Drone assigned', body: 'A drone has been assigned to Bento lunch.', createdAt: minutesAgo(20) };
const readOne = { ...unread, id: 'n3', title: 'Delivery completed', body: 'Vitamin C was delivered.', read: true, createdAt: daysAgo(3) };

function mockNotifications(
  state: Partial<{ data: unknown[] | undefined; loading: boolean; error: string }> = {},
) {
  (useNotifications as jest.Mock).mockReturnValue({
    data: [unread, unreadToo, readOne],
    loading: false,
    error: null,
    ...actions,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  mockNotifications();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('NotificationScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the unread count, and each notification with its age', async () => {
    await render(<NotificationScreen />);
    expect(screen.getByRole('header', { name: 'Notifications' })).toBeOnTheScreen();
    expect(screen.getByText('2 unread notifications')).toBeOnTheScreen();
    expect(screen.getByText('Drone is on the way')).toBeOnTheScreen();
    expect(screen.getByText('Vitamin C was delivered.')).toBeOnTheScreen();
    expect(screen.getByText('5 min ago')).toBeOnTheScreen();
    expect(screen.getByText('3 days ago')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Read all' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('marks which notifications are unread for screen readers', async () => {
    await render(<NotificationScreen />);
    // "Unread" is part of the row's own label; read rows do not say it.
    expect(screen.getAllByRole('button', { name: /^Unread/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /^Unread. Drone is on the way/ })).toBeOnTheScreen();
    const readRow = screen.getByRole('button', { name: /Delivery completed/ });
    expect(readRow.props.accessibilityLabel ?? '').not.toMatch(/Unread/);
  });

  it('reserves the dot slot in read rows too, so the times line up', async () => {
    await render(<NotificationScreen />);
    const slotWidth = (title: string) => {
      const row = screen.getByText(title).parent!.parent!.parent!;
      const dot = row.children[row.children.length - 1] as unknown as { props: { style: unknown } };
      return StyleSheet.flatten(dot.props.style as object) as { width: number; backgroundColor?: string };
    };
    expect(slotWidth('Delivery completed').width).toBe(slotWidth('Drone is on the way').width);
    expect(slotWidth('Delivery completed').backgroundColor).toBeUndefined();
  });

  it('says so when everything is read and offers no Read all', async () => {
    mockNotifications({ data: [readOne] });
    await render(<NotificationScreen />);
    expect(screen.getByText("You're all caught up")).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Read all' })).not.toBeOnTheScreen();
  });

  it('uses the singular for one unread notification', async () => {
    mockNotifications({ data: [unread, readOne] });
    await render(<NotificationScreen />);
    expect(screen.getByText('1 unread notification')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('marks a notification as read when its row is pressed', async () => {
    await render(<NotificationScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Drone assigned/ }));
    expect(actions.markAsRead).toHaveBeenCalledWith('n2');
    expect(router.push).not.toHaveBeenCalled(); // it is not about a delivery
  });

  it('opens the delivery a notification is about, and marks only an unread one', async () => {
    const data = { deliveryId: 'd-1', status: 'IN_TRANSIT' };
    mockNotifications({ data: [{ ...unread, data }, { ...readOne, data }] });
    await render(<NotificationScreen />);

    await fireEvent.press(screen.getByRole('button', { name: /Drone is on the way/ }));
    expect(actions.markAsRead).toHaveBeenCalledWith('n1');
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });

    await fireEvent.press(screen.getByRole('button', { name: /Delivery completed/ }));
    expect(actions.markAsRead).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledTimes(2);
  });

  it('marks everything as read with Read all', async () => {
    await render(<NotificationScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Read all' }));
    expect(actions.markAllAsRead).toHaveBeenCalledTimes(1);
  });

  // States the artboard omits
  it('shows the empty state when there are no notifications', async () => {
    mockNotifications({ data: [] });
    await render(<NotificationScreen />);
    expect(screen.getByText('No notifications yet')).toBeOnTheScreen();
    expect(screen.getByText("You'll see delivery updates and alerts here")).toBeOnTheScreen();
  });

  it('shows no list or count while loading', async () => {
    mockNotifications({ data: undefined, loading: true });
    await render(<NotificationScreen />);
    expect(screen.getByLabelText('Loading notifications')).toBeOnTheScreen();
    expect(screen.queryByText('No notifications yet')).not.toBeOnTheScreen();
    expect(screen.queryByText("You're all caught up")).not.toBeOnTheScreen();
  });

  it('keeps the last notification clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<NotificationScreen />);
    const scroll = screen.getByTestId('notifications-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });

  it('says so when they cannot be loaded, and not that there are none', async () => {
    mockNotifications({ data: undefined, error: 'No connection' });
    await render(<NotificationScreen />);
    expect(screen.getByText("Couldn't load your notifications")).toBeOnTheScreen();
    expect(screen.queryByText('No notifications yet')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(actions.refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the list when it cannot be refreshed', async () => {
    mockNotifications({ error: 'No connection' });
    await render(<NotificationScreen />);
    expect(screen.getByText("Couldn't refresh your notifications. This may be out of date.")).toBeOnTheScreen();
    expect(screen.getByText('Drone is on the way')).toBeOnTheScreen();
  });

  it('opens the conversation that an answer of support belongs to', async () => {
    mockNotifications({ data: [{ ...unread, title: 'Support answered', data: { ticketId: 't-1' } }] });
    await render(<NotificationScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Support answered/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/support-ticket', params: { ticketId: 't-1' } });
  });
});
