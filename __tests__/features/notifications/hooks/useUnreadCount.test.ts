import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useUnreadCount } from '@/features/notifications/hooks/useUnreadCount';
import { notificationApi } from '@/features/notifications/services/notificationApi';
import { useInView } from '@/hooks/useInView';

jest.mock('@/hooks/useInView', () => ({ useInView: jest.fn() }));
// ── Mock notificationApi ──────────────────────────────────────────────────────
jest.mock('@/features/notifications/services/notificationApi');

const mockedNotificationApi = notificationApi as jest.Mocked<typeof notificationApi>;

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('useUnreadCount', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (useInView as jest.Mock).mockReturnValue(true);
  });

  it('counts again when the screen comes back into view', async () => {
    mockedNotificationApi.getUnreadCount.mockResolvedValueOnce({ count: 5 }).mockResolvedValueOnce({ count: 0 });
    const { result, rerender } = await renderHook(() => useUnreadCount());
    await waitFor(() => expect(result.current.count).toBe(5));

    (useInView as jest.Mock).mockReturnValue(false); // the notifications are open, and read
    await rerender(undefined);
    (useInView as jest.Mock).mockReturnValue(true);
    await rerender(undefined);

    await waitFor(() => expect(result.current.count).toBe(0));
  });

  it('calls notificationApi.getUnreadCount() on mount and sets count', async () => {
    mockedNotificationApi.getUnreadCount.mockResolvedValueOnce({ count: 5 });

    const { result } = await renderHook(() => useUnreadCount());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockedNotificationApi.getUnreadCount).toHaveBeenCalledTimes(1);
    expect(result.current.count).toBe(5);
  });

  it('count defaults to 0', async () => {
    mockedNotificationApi.getUnreadCount.mockReturnValueOnce(new Promise(() => {}));

    const { result } = await renderHook(() => useUnreadCount());

    expect(result.current.count).toBe(0);
  });

  it('on error keeps previous count', async () => {
    mockedNotificationApi.getUnreadCount
      .mockResolvedValueOnce({ count: 3 })
      .mockRejectedValueOnce(new Error('Server error'));

    const { result } = await renderHook(() => useUnreadCount());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.count).toBe(3);

    // trigger refetch that fails
    await act(async () => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // count should remain 3
    expect(result.current.count).toBe(3);
  });

  it('refetch re-fetches the unread count', async () => {
    mockedNotificationApi.getUnreadCount
      .mockResolvedValueOnce({ count: 5 })
      .mockResolvedValueOnce({ count: 2 });

    const { result } = await renderHook(() => useUnreadCount());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.count).toBe(5);

    await act(async () => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.count).toBe(2);
    });

    expect(mockedNotificationApi.getUnreadCount).toHaveBeenCalledTimes(2);
  });
});
