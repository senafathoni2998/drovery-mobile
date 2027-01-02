import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TicketThreadScreen } from '@/features/support/screens/TicketThreadScreen/TicketThreadScreen';
import { useTicketThread } from '@/features/support/hooks/useTicketThread';
import { ticketsApi } from '@/features/support/services/ticketsApi';

jest.mock('@/features/support/hooks/useTicketThread', () => ({ useTicketThread: jest.fn() }));

jest.mock('@/features/support/services/ticketsApi', () => ({ ticketsApi: { create: jest.fn() } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), setParams: jest.fn() };
const create = ticketsApi.create as jest.Mock;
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

const refetch = jest.fn();
const loadEarlier = jest.fn();

function mockThread(state: Record<string, unknown> = {}) {
  (useTicketThread as jest.Mock).mockReturnValue({
    messages,
    isKnown: true,
    hasMore: false,
    loading: false,
    loadingEarlier: false,
    error: null,
    refetch,
    loadEarlier,
    send,
    ...state,
  });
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

  it('puts the text back when sending fails, and says so', async () => {
    send.mockRejectedValueOnce(new Error('No internet connection'));
    await render(<TicketThreadScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Thank you');
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(screen.getByLabelText('Message').props.value).toBe('Thank you'));
    const message = 'Your message was not sent. No internet connection';
    expect(screen.getByRole('alert', { name: message })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.queryByRole('alert', { name: message })).toBeNull();
    expect(screen.getByLabelText('Message').props.value).toBe('');
  });

  it('keeps what was typed while the message was on its way', async () => {
    let fail!: (reason: Error) => void;
    send.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    await render(<TicketThreadScreen />);
    await fireEvent.changeText(screen.getByLabelText('Message'), 'One');
    const pressed = fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(screen.getByLabelText('Message').props.value).toBe(''));
    await fireEvent.changeText(screen.getByLabelText('Message'), 'Two');
    await act(async () => fail(new Error('No internet connection')));
    await pressed;
    expect(screen.getByLabelText('Message').props.value).toBe('One\nTwo');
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
    mockThread({ loading: true, isKnown: false, messages: [] });
    await render(<TicketThreadScreen />);
    expect(screen.getByTestId('thread-loading')).toBeOnTheScreen();
    expect(screen.getByLabelText('Message')).toBeDisabled();
  });

  it('shows the error, and tries again', async () => {
    mockThread({ error: 'Network down', isKnown: false, messages: [] });
    await render(<TicketThreadScreen />);
    expect(screen.getByText("Couldn't load your messages")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    expect(screen.queryByText('No messages yet')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the talk when it cannot be refreshed', async () => {
    mockThread({ error: 'Network down' });
    await render(<TicketThreadScreen />);
    expect(screen.getByText("Couldn't refresh your messages. This may be out of date.")).toBeOnTheScreen();
    expect(screen.getByText('Ticket moved to In progress')).toBeOnTheScreen();
  });

  it('offers the earlier messages of a long talk', async () => {
    mockThread({ hasMore: true });
    await render(<TicketThreadScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load earlier messages' }));
    expect(loadEarlier).toHaveBeenCalledTimes(1);
    await screen.unmount();
    mockThread();
    await render(<TicketThreadScreen />);
    expect(screen.queryByRole('button', { name: 'Load earlier messages' })).toBeNull();
  });

  it('goes down to a new message, and stays where it is for earlier ones', async () => {
    const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockImplementation(() => undefined);
    const grow = () => fireEvent(screen.getByTestId('thread-scroll'), 'contentSizeChange', 390, 900);
    const { rerender } = await render(<TicketThreadScreen />);
    await grow();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
    mockThread({ messages: [msg({ id: 'm0', createdAt: '2026-12-14T09:12:00.000Z' }), ...messages] });
    await rerender(<TicketThreadScreen />);
    await grow();
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
    const answer = msg({ id: 'm4', senderRole: 'AGENT' });
    mockThread({ messages: [...messages, answer] });
    await rerender(<TicketThreadScreen />);
    await grow();
    expect(scrollToEnd).toHaveBeenCalledTimes(2);

    // Somebody who reads further up is left there, until they write something themselves.
    await fireEvent.scroll(screen.getByTestId('thread-scroll'), {
      nativeEvent: {
        contentOffset: { y: 0 },
        contentSize: { height: 2000 },
        layoutMeasurement: { height: 600 },
      },
    });
    mockThread({ messages: [...messages, answer, msg({ id: 'm5', senderRole: 'AGENT' })] });
    await rerender(<TicketThreadScreen />);
    await grow();
    await fireEvent(screen.getByTestId('thread-scroll'), 'layout');
    expect(scrollToEnd).toHaveBeenCalledTimes(2);
    mockThread({ messages: [...messages, answer, msg({ id: 'm6' })] });
    await rerender(<TicketThreadScreen />);
    await grow();
    expect(scrollToEnd).toHaveBeenCalledTimes(3);
    scrollToEnd.mockRestore();
  });

  it('keeps the newest message in view when the keyboard takes away room', async () => {
    const scrollToEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd').mockImplementation(() => undefined);
    await render(<TicketThreadScreen />);
    await fireEvent(screen.getByTestId('thread-scroll'), 'layout');
    expect(scrollToEnd).toHaveBeenCalledTimes(1);
    scrollToEnd.mockRestore();
  });

  it('dates a message that is not from today', async () => {
    const today = new Date();
    today.setHours(9, 5);
    const before = new Date(today.getTime() - 3 * 24 * 3600 * 1000);
    mockThread({
      messages: [msg({ createdAt: before.toISOString() }), msg({ id: 'm2', createdAt: today.toISOString() })],
    });
    await render(<TicketThreadScreen />);
    const day = before.toLocaleDateString([], { day: 'numeric', month: 'short' });
    const clock = today.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    expect(screen.getByText(clock)).toBeOnTheScreen();
    expect(screen.getByText(`${day}, ${clock}`)).toBeOnTheScreen();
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

  describe('a talk that has not started', () => {
    beforeEach(() => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({});
      mockThread({ messages: [], isKnown: false, loading: false });
    });

    it('starts with the first message', async () => {
      create.mockResolvedValue({ ticketId: 't-9' });
      await render(<TicketThreadScreen />);
      expect(screen.getByText('How can we help?')).toBeOnTheScreen();
      await fireEvent.changeText(screen.getByLabelText('Message'), ' Where is my parcel? ');
      await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
      expect(create).toHaveBeenCalledWith('Where is my parcel?');
      expect(send).not.toHaveBeenCalled();
      expect(router.setParams).toHaveBeenCalledWith({ ticketId: 't-9', about: '' });
    });

    it('keeps the message when it did not arrive', async () => {
      create.mockRejectedValue(new Error('No internet connection'));
      await render(<TicketThreadScreen />);
      await fireEvent.changeText(screen.getByLabelText('Message'), 'Where is my parcel?');
      await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
      expect(screen.getByLabelText('Message')).toHaveProp('value', 'Where is my parcel?');
      expect(
        screen.getByRole('alert', { name: 'Your message was not sent. No internet connection' }),
      ).toBeOnTheScreen();
    });

    it('names the delivery that it is about', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ about: 'A3F9C1B2' });
      await render(<TicketThreadScreen />);
      expect(screen.getByLabelText('Message')).toHaveProp('value', 'About delivery A3F9C1B2: ');
    });
  });
});
