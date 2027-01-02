import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useDeliveryTracking } from '@/features/delivery/hooks/useDeliveryTracking';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { presentLocalNotification } from '@/services/notifications/push';
import type { ApiDelivery } from '@/services/api/types';

jest.mock('@/hooks/useInView', () => ({ useInView: () => true }));
jest.mock('@/features/delivery/services/deliveryApi');
jest.mock('@/services/notifications/push', () => ({
  presentLocalNotification: jest.fn(),
  configureNotificationHandler: jest.fn(),
  registerForPushNotifications: jest.fn(),
}));
// No real WebSocket under jest — fall back to poll mode.
jest.mock('@/services/api/trackingSocket', () => ({
  openTracking: jest.fn(
    ({ callbacks }: { callbacks: { onUnavailable: (r: string) => void } }) => {
      queueMicrotask(() => callbacks.onUnavailable('no-websocket'));
      return { close: jest.fn() };
    },
  ),
}));

const mockedApi = deliveryApi as jest.Mocked<typeof deliveryApi>;
const mockedPresent = presentLocalNotification as jest.Mock;

const mk = (status: ApiDelivery['status']): ApiDelivery =>
  ({ id: 'del-1', status } as unknown as ApiDelivery);

describe('useDeliveryTracking — status-change notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockedApi.getById
      .mockResolvedValueOnce(mk('IN_TRANSIT'))
      .mockResolvedValueOnce(mk('AWAITING_HANDOFF'));
  });
  afterEach(() => jest.useRealTimers());

  it('does not notify on the initial load but does on a status change', async () => {
    const { result } = await renderHook(() => useDeliveryTracking('del-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockedPresent).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });

    expect(result.current.data?.status).toBe('AWAITING_HANDOFF');
    expect(mockedPresent).toHaveBeenCalledTimes(1);
    expect(mockedPresent).toHaveBeenCalledWith(
      'Awaiting Handoff',
      expect.any(String),
      expect.objectContaining({ status: 'AWAITING_HANDOFF' }),
    );
  });

  it('does not notify the customer of what they did on the screen themselves', async () => {
    const { result } = await renderHook(() => useDeliveryTracking('del-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.data?.status).toBe('AWAITING_HANDOFF');
    expect(mockedPresent).not.toHaveBeenCalled();
  });
});
