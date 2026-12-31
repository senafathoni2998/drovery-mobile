import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OrdersScreen } from '@/features/orders/screens/OrdersScreen/OrdersScreen';
import { useDeliveries } from '@/features/orders/hooks/useDeliveries';
import { toWireDate } from '@/features/delivery/utils/pickupDateTime';

jest.mock('@/features/orders/hooks/useDeliveries', () => ({ useDeliveries: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refetch = jest.fn();

const base = {
  userId: 'user-1',
  failureReason: null,
  pickupDate: `${toWireDate(new Date())}T00:00:00.000Z`,
  updatedAt: '2026-12-12T08:00:00.000Z',
};
const transit = {
  ...base,
  id: 'uuid-1',
  trackingId: 'A3F9C1B2',
  status: 'IN_TRANSIT',
  packages: 'Aspirin (Healthcare)',
  pickupTime: '11:00',
};
const assigned = {
  ...base,
  id: 'uuid-2',
  trackingId: '7D20E4A9',
  status: 'DRONE_ASSIGNED',
  packages: 'Bento lunch (Food)',
  pickupTime: '12:30',
};

function load(items: unknown[], loading = false) {
  (useDeliveries as jest.Mock).mockReturnValue({ items, loading, refetch });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  load([transit, assigned]);
});

describe('OrdersScreen', () => {
  // What the restyle introduces
  it('opens with the Delivery heading, the search field and the sort button', async () => {
    await render(<OrdersScreen />);
    expect(screen.getByRole('header', { name: 'Delivery' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Search by title or ID')).toHaveProp('placeholder', 'Search by title or ID');
    expect(screen.getByRole('button', { name: 'Sort deliveries' })).toBeOnTheScreen();
    // A tab root has nowhere to go back to.
    expect(screen.queryByRole('button', { name: 'Go back' })).not.toBeOnTheScreen();
  });

  it('offers the four statuses as tabs, Current selected', async () => {
    await render(<OrdersScreen />);
    for (const name of ['Current', 'Scheduled', 'Completed', 'Canceled']) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Current' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Completed' })).not.toBeSelected();
  });

  it('shows each delivery with its id, status chip and time', async () => {
    await render(<OrdersScreen />);
    expect(screen.getByText('Aspirin (Healthcare)')).toBeOnTheScreen();
    expect(screen.getByText('ID A3F9C1B2')).toBeOnTheScreen();
    expect(screen.getByText('In Transit')).toBeOnTheScreen();
    // The list comes without an arrival, so the time is the pickup and says so.
    expect(screen.getByText('Pickup 11:00 AM')).toBeOnTheScreen();
    expect(screen.queryByText(/ETA/)).not.toBeOnTheScreen();
    expect(screen.getByText('Drone Assigned')).toBeOnTheScreen();
  });

  it('lists the sort choices in the design wording and marks the current one', async () => {
    await render(<OrdersScreen />);
    expect(screen.queryByRole('button', { name: 'Title, A to Z' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Sort deliveries' }));
    expect(screen.getByRole('button', { name: 'Most recent' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Title, A to Z' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Status' })).toBeOnTheScreen();
  });

  it('draws the row that holds the sort menu above the status tabs', async () => {
    await render(<OrdersScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sort deliveries' }));
    const row = screen.getByRole('button', { name: 'Most recent' }).parent!.parent!;
    expect(row.children).toContain(screen.getByRole('button', { name: 'Sort deliveries' }));
    const z = StyleSheet.flatten(row.props.style).zIndex;
    const tab = StyleSheet.flatten(screen.getByRole('button', { name: 'Scheduled' }).props.style);
    expect(z).toBeGreaterThan(tab?.zIndex ?? 0);
  });

  // Behaviour that must survive
  it('opens a delivery in its detail screen', async () => {
    await render(<OrdersScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Bento lunch/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'uuid-2' } });
  });

  it('asks for the chosen status', async () => {
    await render(<OrdersScreen />);
    expect(useDeliveries).toHaveBeenLastCalledWith({ status: 'current', q: undefined, sort: 'recent' });
    await fireEvent.press(screen.getByRole('button', { name: 'Completed' }));
    expect(useDeliveries).toHaveBeenLastCalledWith({ status: 'completed', q: undefined, sort: 'recent' });
    expect(screen.getByRole('button', { name: 'Completed' })).toBeSelected();
  });

  it('starts on the status named in the link', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ tab: 'scheduled' });
    await render(<OrdersScreen />);
    expect(useDeliveries).toHaveBeenLastCalledWith({ status: 'scheduled', q: undefined, sort: 'recent' });
    expect(screen.getByRole('button', { name: 'Scheduled' })).toBeSelected();
  });

  it('searches by what is typed', async () => {
    await render(<OrdersScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search by title or ID'), 'aspirin');
    expect(useDeliveries).toHaveBeenLastCalledWith({ status: 'current', q: 'aspirin', sort: 'recent' });
  });

  it('sorts by the chosen option and closes the menu', async () => {
    await render(<OrdersScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sort deliveries' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Title, A to Z' }));
    expect(useDeliveries).toHaveBeenLastCalledWith({ status: 'current', q: undefined, sort: 'title' });
    expect(screen.queryByRole('button', { name: 'Most recent' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Sort deliveries' }));
    expect(screen.getByRole('button', { name: 'Title, A to Z' })).toBeSelected();
  });

  // States the artboard omits
  it('says so when nothing is found', async () => {
    load([]);
    await render(<OrdersScreen />);
    expect(screen.getByText('No deliveries found')).toBeOnTheScreen();
    expect(screen.getByText('Try another status or a different search.')).toBeOnTheScreen();
  });

  it('shows a spinner while loading, not the list', async () => {
    load([], true);
    await render(<OrdersScreen />);
    expect(screen.getByLabelText('Loading deliveries')).toBeOnTheScreen();
    expect(screen.queryByText('No deliveries found')).not.toBeOnTheScreen();
  });

  it('shows the booked day of a scheduled delivery the way every other screen does', async () => {
    // Far off, so that it is never today: today's pickup is shown without its day.
    load([{ ...transit, status: 'SCHEDULED', pickupDate: '2099-01-03T00:00:00.000Z', pickupTime: '09:00' }]);
    await render(<OrdersScreen />);
    expect(screen.getByText('Pickup Jan 3, 2099, 09:00 AM')).toBeOnTheScreen();
  });

  it('explains a failed delivery instead of showing a time', async () => {
    load([{ ...transit, status: 'DELIVERY_FAILED', failureReason: 'WEATHER_ABORT' }]);
    await render(<OrdersScreen />);
    expect(screen.getByText('Delivery Failed')).toBeOnTheScreen();
    expect(screen.getByText('The flight was aborted due to unsafe weather.')).toBeOnTheScreen();
  });
});
