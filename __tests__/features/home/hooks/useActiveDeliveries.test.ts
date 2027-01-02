import { renderHook } from '@testing-library/react-native';
import { useActiveDeliveries } from '@/features/home/hooks/useActiveDeliveries';
import { useUpcomingDeliveries } from '@/features/home/hooks/useUpcomingDeliveries';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { list: jest.fn() } }));
const list = deliveryApi.list as jest.Mock;

beforeEach(() => list.mockReset());

describe('useActiveDeliveries', () => {
  it('asks for the ones furthest along, and counts all of them', async () => {
    list.mockResolvedValue({ items: [{ id: 'd-1' }], total: 29 });
    const { result } = await renderHook(() => useActiveDeliveries());
    expect(list).toHaveBeenCalledWith({ status: 'current', sort: 'progress', limit: 5 });
    expect(result.current).toMatchObject({ data: [{ id: 'd-1' }], total: 29, isKnown: true });
  });

  it('does not claim that there are none when they could not be loaded', async () => {
    list.mockRejectedValue(new Error('No connection'));
    const { result } = await renderHook(() => useActiveDeliveries());
    expect(result.current).toMatchObject({ data: [], isKnown: false, error: 'No connection' });
  });
});

describe('useUpcomingDeliveries', () => {
  it('asks for the planned ones', async () => {
    list.mockResolvedValue({ items: [{ id: 'd-2' }], total: 4 });
    const { result } = await renderHook(() => useUpcomingDeliveries());
    expect(list).toHaveBeenCalledWith({ status: 'scheduled', limit: 3 });
    expect(result.current).toMatchObject({ data: [{ id: 'd-2' }], total: 4 });
  });
});
