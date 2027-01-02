import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { RecurringDeliveriesScreen } from '@/features/recurring/screens/RecurringDeliveriesScreen/RecurringDeliveriesScreen';
import { useRecurringDeliveries } from '@/features/recurring/hooks/useRecurringDeliveries';

jest.mock('@/features/recurring/hooks/useRecurringDeliveries', () => ({
  useRecurringDeliveries: jest.fn(),
}));


// Icons render as a text carrying their family and name, so a test can tell the outline pin from the filled one.
jest.mock('@expo/vector-icons', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { Text } = require('react-native');
  const React = require('react');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const icon = (family: string) => {
    const Icon = ({ name }: { name: string }) => React.createElement(Text, { testID: `${family}:${name}` });
    Icon.displayName = family;
    return Icon;
  };
  return { Ionicons: icon('Ionicons'), MaterialIcons: icon('MaterialIcons') };
});

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const actions = { refetch: jest.fn(), pause: jest.fn(), resume: jest.fn(), remove: jest.fn() };

const weekly = {
  id: 'r1',
  receiver: 'Vitamin Contoh',
  fromAddress: 'Jl. Contoh No. 5',
  toAddress: 'Jl. Percobaan No. 17',
  freq: 'WEEKLY',
  daysOfWeek: [5, 1, 3],
  timeOfDay: '09:00',
  active: true,
  nextRunAt: '2027-01-04T02:00:00.000Z',
};
const daily = {
  ...weekly,
  id: 'r2',
  receiver: 'Bento Contoh',
  freq: 'DAILY',
  daysOfWeek: [],
  timeOfDay: '11:30',
  active: false,
};

function mockRecurring(state: Partial<{ data: unknown[]; loading: boolean; error: string | null }> = {}) {
  (useRecurringDeliveries as jest.Mock).mockReturnValue({
    data: [weekly, daily],
    loading: false,
    error: null,
    ...actions,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  actions.pause.mockResolvedValue(undefined);
  actions.resume.mockResolvedValue(undefined);
  actions.remove.mockResolvedValue(undefined);
  mockRecurring();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('RecurringDeliveriesScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and a card per schedule with its route, cadence and status', async () => {
    await render(<RecurringDeliveriesScreen />);
    expect(screen.getByRole('header', { name: 'Recurring deliveries' })).toBeOnTheScreen();
    expect(screen.getByText('Vitamin Contoh')).toBeOnTheScreen();
    expect(screen.getByText('Bento Contoh')).toBeOnTheScreen();
    expect(screen.getAllByText('From')).toHaveLength(2);
    expect(screen.getAllByText('Jl. Percobaan No. 17')).toHaveLength(2);
    expect(screen.getByText('Mon, Wed, Fri at 09:00 AM')).toBeOnTheScreen();
    expect(screen.getByText('Next: Mon, Jan 4, 2027')).toBeOnTheScreen();
    expect(screen.getByText('Every day at 11:30 AM')).toBeOnTheScreen();
    expect(screen.getByText('Paused: no deliveries until you resume it')).toBeOnTheScreen();
    // Sentence-case status chips, not all caps.
    expect(screen.getByText('Active')).toBeOnTheScreen();
    expect(screen.getByText('Paused')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('joins From and To with the shared dotted line and draws the drop-off pin as an outline', async () => {
    await render(<RecurringDeliveriesScreen />);
    expect(screen.getAllByTestId('route-connector', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByTestId('Ionicons:location-outline', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.queryByTestId('MaterialIcons:place', { includeHiddenElements: true })).toBeNull();
  });

  it('centres the status chip vertically with the receiver', async () => {
    await render(<RecurringDeliveriesScreen />);
    for (const id of ['r1', 'r2']) {
      expect(StyleSheet.flatten(screen.getByTestId(`recurring-status-${id}`).props.style).alignSelf).toBe('center');
    }
  });

  it('offers Pause on an active schedule, Resume on a paused one, and Delete on both', async () => {
    await render(<RecurringDeliveriesScreen />);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(2);
  });

  it('shows the empty state', async () => {
    mockRecurring({ data: [] });
    await render(<RecurringDeliveriesScreen />);
    expect(screen.getByText('No recurring deliveries')).toBeOnTheScreen();
    expect(screen.getByText(/choose Repeat this delivery/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'See my deliveries' }));
    expect(router.push).toHaveBeenCalledWith('/orders?tab=completed');
  });

  // Behaviour that must survive
  it('pauses an active schedule and resumes a paused one', async () => {
    await render(<RecurringDeliveriesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
    expect(actions.pause).toHaveBeenCalledWith('r1');
    await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
    expect(actions.resume).toHaveBeenCalledWith('r2');
  });

  it('alerts the error when pausing fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    actions.pause.mockRejectedValue(new Error('Server said no'));
    await render(<RecurringDeliveriesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn't pause it", 'Server said no'));
    alert.mockRestore();
  });

  it('asks before deleting and deletes only after the owner confirms', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<RecurringDeliveriesScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Delete' })[0]);
    expect(alert).toHaveBeenCalledWith(
      'Delete Schedule',
      'Are you sure you want to delete this recurring delivery? This stops all future deliveries.',
      expect.any(Array),
    );
    expect(actions.remove).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await buttons.find((b) => b.text === 'Delete')!.onPress!();
    expect(actions.remove).toHaveBeenCalledWith('r1');
    alert.mockRestore();
  });

  // States the artboard omits
  it('shows the load error with a Try again button', async () => {
    mockRecurring({ data: [], error: 'Network down' });
    await render(<RecurringDeliveriesScreen />);
    expect(screen.getByText("Couldn't load your recurring deliveries")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(actions.refetch).toHaveBeenCalledTimes(1);
  });

  it('shows no empty state or error while loading', async () => {
    mockRecurring({ data: [], loading: true });
    await render(<RecurringDeliveriesScreen />);
    expect(screen.queryByText('No recurring deliveries')).not.toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load your recurring deliveries")).not.toBeOnTheScreen();
  });

  it('keeps the last card clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<RecurringDeliveriesScreen />);
    const scroll = screen.getByTestId('recurring-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
