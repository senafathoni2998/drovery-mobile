import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TicketsScreen } from '@/features/support/screens/TicketsScreen/TicketsScreen';
import { useTickets } from '@/features/support/hooks/useTickets';

jest.mock('@/features/support/hooks/useTickets', () => ({ useTickets: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refetch = jest.fn();

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const ticket = (over: Record<string, unknown>) => ({
  id: 't1',
  userId: 'u1',
  message: 'Package returned to base',
  status: 'IN_PROGRESS',
  lastMessageAt: hoursAgo(2),
  createdAt: hoursAgo(30),
  updatedAt: hoursAgo(2),
  ...over,
});

const tickets = [
  ticket({}),
  ticket({ id: 't2', message: 'Change receiver for a scheduled delivery', status: 'OPEN' }),
  ticket({ id: 't3', message: 'Promo code not applied', status: 'RESOLVED' }),
  ticket({ id: 't4', message: 'Old question', status: 'CLOSED' }),
];

function mockTickets(
  state: Partial<{ data: unknown[] | undefined; loading: boolean; error: string | null }> = {},
) {
  (useTickets as jest.Mock).mockReturnValue({ data: tickets, loading: false, error: null, refetch, ...state });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  mockTickets();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('TicketsScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and goes back from the back button', async () => {
    await render(<TicketsScreen />);
    expect(screen.getByRole('header', { name: 'Support tickets' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('shows one card per ticket with its subject, status chip and last update', async () => {
    await render(<TicketsScreen />);
    expect(screen.getByText('Package returned to base')).toBeOnTheScreen();
    expect(screen.getByText('Change receiver for a scheduled delivery')).toBeOnTheScreen();
    expect(screen.getByText('In progress')).toBeOnTheScreen();
    expect(screen.getByText('Open')).toBeOnTheScreen();
    expect(screen.getByText('Resolved')).toBeOnTheScreen();
    expect(screen.getByText('Closed')).toBeOnTheScreen();
    expect(screen.getAllByText('Updated 2h ago')).toHaveLength(4);
  });

  it('adds the note about where conversations appear under the list', async () => {
    await render(<TicketsScreen />);
    expect(screen.getByText('When you contact support, your conversations appear here.')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('opens the conversation of the pressed ticket', async () => {
    await render(<TicketsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Promo code not applied/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/support-ticket',
      params: { ticketId: 't3' },
    });
  });

  // States the artboard omits
  it('shows a spinner while loading and no tickets', async () => {
    mockTickets({ loading: true, data: undefined });
    await render(<TicketsScreen />);
    expect(screen.queryByText('Package returned to base')).toBeNull();
    expect(screen.queryByText('No support tickets')).toBeNull();
    expect(screen.getByTestId('tickets-loading')).toBeOnTheScreen();
  });

  it('tells the user when there are no tickets', async () => {
    mockTickets({ data: [] });
    await render(<TicketsScreen />);
    expect(screen.getByText('No support tickets')).toBeOnTheScreen();
    expect(screen.getByText('When you contact support, your conversations will appear here.')).toBeOnTheScreen();
  });

  it('shows the error and retries from the button', async () => {
    mockTickets({ data: undefined, error: 'Network down' });
    await render(<TicketsScreen />);
    expect(screen.getByText("Couldn't load your tickets")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('lets the last ticket clear the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<TicketsScreen />);
    const scroll = screen.getByTestId('tickets-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24 + 24);
  });

  it('keeps the list when it cannot be refreshed', async () => {
    mockTickets({ error: 'Network down' });
    await render(<TicketsScreen />);
    expect(screen.getByText("Couldn't refresh your tickets. This may be out of date.")).toBeOnTheScreen();
    expect(screen.getByText('Package returned to base')).toBeOnTheScreen();
  });
});
