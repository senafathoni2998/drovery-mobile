import { renderHook, act } from '@testing-library/react-native';
import { useDeliveries } from '@/features/orders/hooks/useDeliveries';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import type { ApiDelivery, PaginatedResponse } from '@/services/api/types';

// ── Mock deliveryApi ──────────────────────────────────────────────────────────
jest.mock('@/features/delivery/services/deliveryApi');

const mockedDeliveryApi = deliveryApi as jest.Mocked<typeof deliveryApi>;

// ── Helpers ───────────────────────────────────────────────────────────────────

const makeMockDelivery = (overrides: Partial<ApiDelivery> = {}): ApiDelivery => ({
  id: 'del-1',
  trackingId: 'TRK-001',
  userId: 'usr-1',
  status: 'PENDING',
  failureReason: null,
  fromAddress: '123 Origin St',
  toAddress: '456 Dest Ave',
  fromLat: -6.2,
  fromLng: 106.8,
  toLat: -6.3,
  toLng: 106.9,
  receiver: 'John Doe',
  packages: 'Box',
  packageSize: 'Medium',
  packageWeight: 2,
  packageTypes: ['fragile'],
  pickupDate: '2024-06-01',
  pickupTime: '10:00 AM',
  estimatedDelivery: '12:00 PM',
  estimatedPrice: 15,
  createdAt: '2024-06-01T00:00:00Z',
  updatedAt: '2024-06-01T00:00:00Z',
  ...overrides,
});

const makePaginatedResponse = (
  items: ApiDelivery[],
  overrides: Partial<PaginatedResponse<ApiDelivery>> = {},
): PaginatedResponse<ApiDelivery> => ({
  items,
  total: items.length,
  page: 1,
  limit: 20,
  ...overrides,
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('useDeliveries', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('asks for the first page of what was chosen, and then for the next', async () => {
    const page = (from: number) =>
      makePaginatedResponse(
        Array.from({ length: 20 }, (_, i) => makeMockDelivery({ id: `del-${from + i}` })),
        { total: 41 },
      );
    mockedDeliveryApi.list.mockResolvedValueOnce(page(1)).mockResolvedValueOnce(page(21));
    const { result } = await renderHook(() => useDeliveries({ status: 'completed', q: 'box', sort: 'title' }));
    const chosen = { status: 'completed', q: 'box', sort: 'title', limit: 20 };
    expect(mockedDeliveryApi.list).toHaveBeenCalledWith({ ...chosen, page: 1 });
    expect(result.current).toMatchObject({ total: 41, isKnown: true, hasMore: true });
    await act(() => result.current.loadMore());
    expect(mockedDeliveryApi.list).toHaveBeenLastCalledWith({ ...chosen, page: 2 });
    expect(result.current.items).toHaveLength(40);
  });

  it.each([
    ['status', { status: 'completed' as const }],
    ['search', { status: 'current' as const, q: 'box' }],
    ['order', { status: 'current' as const, sort: 'title' as const }],
  ])('starts again for another %s', async (_what, next) => {
    mockedDeliveryApi.list
      .mockResolvedValueOnce(makePaginatedResponse([makeMockDelivery()]))
      .mockResolvedValueOnce(makePaginatedResponse([makeMockDelivery({ id: 'del-2' })]));
    const { result, rerender } = await renderHook<
      ReturnType<typeof useDeliveries>,
      { params: Parameters<typeof useDeliveries>[0] }
    >(({ params }) => useDeliveries(params), { initialProps: { params: { status: 'current' } } });
    await rerender({ params: next });
    expect(mockedDeliveryApi.list).toHaveBeenLastCalledWith(expect.objectContaining(next));
    expect(result.current.items.map((item) => item.id)).toEqual(['del-2']);
  });

  it('does not claim that there are none when they could not be loaded', async () => {
    mockedDeliveryApi.list.mockRejectedValueOnce(new Error('Server error'));
    const { result } = await renderHook(() => useDeliveries({}));
    expect(result.current).toMatchObject({ items: [], isKnown: false, error: 'Server error', loading: false });
  });
});
