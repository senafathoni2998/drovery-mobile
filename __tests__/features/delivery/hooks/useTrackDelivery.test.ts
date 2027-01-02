import { act, renderHook } from '@testing-library/react-native';
import { useTrackDelivery } from '@/features/delivery/hooks/useTrackDelivery';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { ApiError } from '@/services/api/apiClient';

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { track: jest.fn() } }));
const track = deliveryApi.track as jest.Mock;

beforeEach(() => track.mockReset());

describe('useTrackDelivery', () => {
  it('asks for nothing by itself', async () => {
    const { result } = await renderHook(() => useTrackDelivery());
    expect(result.current).toMatchObject({ loading: false, error: null });
    expect(track).not.toHaveBeenCalled();
  });

  it('hands over the delivery that it found', async () => {
    track.mockResolvedValue({ id: 'd-1' });
    const { result } = await renderHook(() => useTrackDelivery());
    let found: unknown;
    await act(async () => {
      found = await result.current.track('A3F9C1B2');
    });
    expect(track).toHaveBeenCalledWith('A3F9C1B2');
    expect(found).toEqual({ id: 'd-1' });
    expect(result.current).toMatchObject({ loading: false, error: null });
  });

  it.each([
    ['there is none', new ApiError(404, { message: 'Delivery A3F9C1B2 not found' }), 'No delivery found with that tracking ID.'],
    ['nobody answered', new ApiError(0, { message: 'No internet connection' }), 'No internet connection'],
    ['the server is in trouble', new ApiError(503, { message: 'Try again later' }), 'Try again later'],
  ])('tells it apart when %s', async (_why, failure, message) => {
    track.mockRejectedValue(failure);
    const { result } = await renderHook(() => useTrackDelivery());
    let found: unknown;
    await act(async () => {
      found = await result.current.track('A3F9C1B2');
    });
    expect(found).toBeNull();
    expect(result.current).toMatchObject({ loading: false, error: message });
    await act(async () => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('says that it is looking', async () => {
    let answer!: (value: unknown) => void;
    track.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result } = await renderHook(() => useTrackDelivery());
    await act(async () => void result.current.track('A3F9C1B2'));
    expect(result.current.loading).toBe(true);
    await act(async () => answer({ id: 'd-1' }));
    expect(result.current.loading).toBe(false);
  });
});
