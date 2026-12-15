import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TicketThreadScreen } from '@/features/support/screens/TicketThreadScreen/TicketThreadScreen';
import { useTicketThread } from '@/features/support/hooks/useTicketThread';

jest.mock('@/features/support/hooks/useTicketThread', () => ({ useTicketThread: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const send = jest.fn();

const msg = (over: Record<string, unknown>) => ({
  id: 'm1',
  ticketId: 't1',
  senderRole: 'USER',
  senderUserId: 'u1',
  content: 'Hi, my parcel was returned. What happened?',
  createdAt: '2026-12-15T09:12:00.000Z',
  ...over,
});

const messages = [
  msg({}),
  msg({ id: 'm2', senderRole: 'AGENT', senderUserId: null, content: 'Sorry about that, the receiver was away.' }),
  msg({ id: 'm3', senderRole: 'SYSTEM', senderUserId: null, content: 'Ticket moved to In progress' }),
];

function mockThread(state: Partial<{ messages: unknown[]; loading: boolean; error: string | null }> = {}) {
  (useTicketThread as jest.Mock).mockReturnValue({ messages, loading: false, error: null, send, ...state });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ ticketId: 't1' });
  send.mockResolvedValue(undefined);
  mockThread();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('TicketThreadScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and goes back from the back button', async () => {
    await render(<TicketThreadScreen />);
    expect(screen.getByRole('header', { name: 'Conversation' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('names the message field and the send button', async () => {
    await render(<TicketThreadScreen />);
    expect(screen.getByLabelText('Message')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Type a message...')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeOnTheScreen();
  });

  it('shows the messages of every sender', async () => {
    await render(<TicketThreadScreen />);
    expect(screen.getByText('Hi, my parcel was returned. What happened?')).toBeOnTheScreen();
    expect(screen.getByText('Sorry about that, the receiver was away.')).toBeOnTheScreen();
    expect(screen.getByText('Ticket moved to In progress')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('keeps send disabled until something is typed', async () => {
    await render(<TicketThreadScreen />);
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Message'), '   ');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Thank you');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });

  it('sends the trimmed text and clears the field', async () => {
    await render(<TicketThreadScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), '  Thank you  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    expect(send).toHaveBeenCalledWith('Thank you');
    await waitFor(() => expect(screen.getByLabelText('Message').props.value).toBe(''));
  });

  it('puts the text back when sending fails', async () => {
    send.mockRejectedValue(new Error('offline'));
    await render(<TicketThreadScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Thank you');
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(screen.getByLabelText('Message').props.value).toBe('Thank you'));
  });

  it('blocks a second send while the first is pending', async () => {
    let resolve!: () => void;
    send.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    await render(<TicketThreadScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'One');
    const pressed = fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled());
    await act(async () => resolve());
    await pressed;
    expect(send).toHaveBeenCalledTimes(1);
  });

  // States the artboard omits
  it('shows a spinner while loading', async () => {
    mockThread({ loading: true, messages: [] });
    await render(<TicketThreadScreen />);
    expect(screen.getByTestId('thread-loading')).toBeOnTheScreen();
    expect(screen.getByLabelText('Message')).toBeDisabled();
  });

  it('shows the error', async () => {
    mockThread({ error: 'Network down', messages: [] });
    await render(<TicketThreadScreen />);
    expect(screen.getByText("Couldn't load messages")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
  });

  it('invites the first message when the thread is empty', async () => {
    mockThread({ messages: [] });
    await render(<TicketThreadScreen />);
    expect(screen.getByText('No messages yet')).toBeOnTheScreen();
    expect(screen.getByText('Send a message to start the conversation.')).toBeOnTheScreen();
  });

  it('keeps the composer above the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<TicketThreadScreen />);
    const bar = screen.getByTestId('thread-composer');
    expect(StyleSheet.flatten(bar.props.style).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
