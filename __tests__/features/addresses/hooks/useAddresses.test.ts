import { act, renderHook } from '@testing-library/react-native';
import { useAddresses } from '@/features/addresses/hooks/useAddresses';
import { addressApi } from '@/features/addresses/services/addressApi';

jest.mock('@/features/addresses/services/addressApi', () => ({
  addressApi: { list: jest.fn(), setDefault: jest.fn(), remove: jest.fn() },
}));
const api = addressApi as jest.Mocked<typeof addressApi>;

const home = { id: 'a1', label: 'Home', address: 'Jl. Contoh Raya No. 21', isDefault: true };
const office = { ...home, id: 'a2', label: 'Office', isDefault: false };
const defaults = (list: { id: string; isDefault: boolean }[]) =>
  list.filter((address) => address.isDefault).map(({ id }) => id);

beforeEach(() => {
  jest.resetAllMocks();
  api.list.mockResolvedValue([home, office] as never);
});

describe('useAddresses', () => {
  it('changes the default once the server has', async () => {
    api.setDefault.mockResolvedValue({ ...office, isDefault: true } as never);
    const { result } = await renderHook(() => useAddresses());
    await act(() => result.current.setDefault('a2'));
    expect(defaults(result.current.data)).toEqual(['a2']);
  });

  it('leaves the default as it is when that fails', async () => {
    api.setDefault.mockRejectedValue(new Error('No internet connection'));
    const { result } = await renderHook(() => useAddresses());
    await act(() => expect(result.current.setDefault('a2')).rejects.toThrow('No internet connection'));
    expect(defaults(result.current.data)).toEqual(['a1']);
  });

  it('keeps an address that could not be removed', async () => {
    api.remove.mockRejectedValue(new Error('No internet connection'));
    const { result } = await renderHook(() => useAddresses());
    await act(() => expect(result.current.remove('a1')).rejects.toThrow('No internet connection'));
    expect(result.current.data).toHaveLength(2);
  });

  it('shows which one is the default after that one was removed', async () => {
    api.remove.mockResolvedValue({ success: true });
    const { result } = await renderHook(() => useAddresses());
    api.list.mockResolvedValue([{ ...office, isDefault: true }] as never);
    await act(() => result.current.remove('a1'));
    expect(result.current.data).toEqual([{ ...office, isDefault: true }]);
    // Removed is removed, also when the list cannot be loaded right after.
    api.list.mockRejectedValue(new Error('No internet connection'));
    await act(() => result.current.remove('a2'));
    expect(result.current.data).toEqual([]);
  });
});
