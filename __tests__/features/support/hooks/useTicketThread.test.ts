import { act, renderHook } from '@testing-library/react-native';
import { useTicketThread } from '@/features/support/hooks/useTicketThread';
import { ticketsApi } from '@/features/support/services/ticketsApi';
import { openSupportChat, type SupportCallbacks } from '@/features/support/services/supportSocket';
import { useInView } from '@/hooks/useInView';

jest.mock('@/features/support/services/ticketsApi', () => ({
  ticketsApi: { getMessages: jest.fn(), sendMessage: jest.fn() },
}));
jest.mock('@/features/support/services/supportSocket', () => ({ openSupportChat: jest.fn() }));
jest.mock('@/hooks/useInView', () => ({ useInView: jest.fn() }));

const getMessages = ticketsApi.getMessages as jest.Mock;
const sendMessage = ticketsApi.sendMessage as jest.Mock;
const close = jest.fn();
/** What the last connection tells the screen. */
let connection: SupportCallbacks;

const message = (n: number) => ({
  id: `m-${n}`,
  ticketId: 't-1',
  content: `Message ${n}`,
  createdAt: new Date(Date.UTC(2027, 0, 2, 9, n)).toISOString(),
});
const messages = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => message(from + i));
const page = (from: number, to: number, hasMore = false) => ({ messages: messages(from, to), total: to, hasMore });

const open = () => renderHook(() => useTicketThread('t-1'));
const shown = (result: { current: ReturnType<typeof useTicketThread> }) =>
  result.current.messages.map(({ id }) => id);

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  (useInView as jest.Mock).mockReturnValue(true);
  (openSupportChat as jest.Mock).mockImplementation(({ callbacks }) => {
    connection = callbacks;
    return { close };
  });
  getMessages.mockResolvedValue(page(1, 2));
});
afterEach(() => jest.useRealTimers());

describe('useTicketThread', () => {
  it('shows what was said, and what is said from now on', async () => {
    const { result } = await open();
    expect(shown(result)).toEqual(['m-1', 'm-2']);
    await act(async () => connection.onMessage(message(3) as never));
    expect(shown(result)).toEqual(['m-1', 'm-2', 'm-3']);
  });

  describe('sending', () => {
    it('sends a request that is answered, also while there is a live connection', async () => {
      sendMessage.mockResolvedValue(message(3));
      const { result } = await open();
      await act(async () => connection.onSubscribed());
      await act(() => result.current.send('  Message 3 '));
      expect(sendMessage).toHaveBeenCalledWith('t-1', 'Message 3');
      // The same message comes over the live connection as well.
      await act(async () => connection.onMessage(message(3) as never));
      expect(shown(result)).toEqual(['m-1', 'm-2', 'm-3']);
    });

    it('tells that it did not arrive', async () => {
      sendMessage.mockRejectedValue(new Error('No internet connection'));
      const { result } = await open();
      await act(() => expect(result.current.send('Hello')).rejects.toThrow('No internet connection'));
      expect(shown(result)).toEqual(['m-1', 'm-2']);
    });
  });

  it('catches up with what was said while the connection was gone', async () => {
    const { result } = await open();
    await act(async () => connection.onSubscribed());
    getMessages.mockResolvedValue(page(1, 5));
    await act(async () => connection.onSubscribed());
    expect(shown(result)).toEqual(['m-1', 'm-2', 'm-3', 'm-4', 'm-5']);
  });

  it('asks every ten seconds while there is no live connection, and not any more once there is', async () => {
    const { result } = await open();
    await act(async () => connection.onUnavailable('drop-exhausted'));
    getMessages.mockResolvedValue(page(1, 3));
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(shown(result)).toEqual(['m-1', 'm-2', 'm-3']);
    await act(async () => connection.onSubscribed());
    const asked = getMessages.mock.calls.length;
    await act(async () => jest.advanceTimersByTime(60_000));
    expect(getMessages).toHaveBeenCalledTimes(asked);
  });

  it('renews an ended session with a request, connects once more, and then only asks', async () => {
    await open();
    expect(openSupportChat).toHaveBeenCalledTimes(1);
    await act(async () => connection.onAuthFailed());
    expect(getMessages).toHaveBeenCalledTimes(2);
    expect(openSupportChat).toHaveBeenCalledTimes(2);
    await act(async () => connection.onAuthFailed());
    expect(openSupportChat).toHaveBeenCalledTimes(2);
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(getMessages).toHaveBeenCalledTimes(3);
  });

  it('brings in the earlier messages, above the ones that are there', async () => {
    getMessages.mockResolvedValue(page(51, 100, true));
    const { result } = await open();
    expect(result.current.hasMore).toBe(true);
    getMessages.mockResolvedValue(page(1, 50));
    await act(() => result.current.loadEarlier());
    expect(getMessages).toHaveBeenLastCalledWith('t-1', 50);
    expect(shown(result)).toHaveLength(100);
    expect(shown(result)[0]).toBe('m-1');
    expect(result.current.hasMore).toBe(false);
    // The newest page always has more before it. That does not bring the button back.
    getMessages.mockResolvedValue(page(51, 100, true));
    await act(() => result.current.refetch());
    expect(result.current.hasMore).toBe(false);
  });

  it('does not claim an empty talk when it could not be loaded', async () => {
    getMessages.mockRejectedValue(new Error('No connection'));
    const { result } = await open();
    expect(result.current).toMatchObject({ isKnown: false, error: 'No connection', loading: false });
    getMessages.mockResolvedValue(page(1, 2));
    await act(() => result.current.refetch());
    expect(result.current).toMatchObject({ isKnown: true, error: null });
  });

  it('lets go of the connection out of view, and catches up when it is back', async () => {
    const { rerender, unmount } = await open();
    (useInView as jest.Mock).mockReturnValue(false);
    await rerender({});
    expect(close).toHaveBeenCalledTimes(1);
    (useInView as jest.Mock).mockReturnValue(true);
    await rerender({});
    expect(getMessages).toHaveBeenCalledTimes(2);
    expect(openSupportChat).toHaveBeenCalledTimes(2);
    await unmount();
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('does not connect any more when the screen is closed before the answer is there', async () => {
    let answer!: (value: unknown) => void;
    getMessages.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { unmount } = await open();
    await unmount();
    await act(async () => answer(page(1, 2)));
    expect(openSupportChat).not.toHaveBeenCalled();
  });
});
