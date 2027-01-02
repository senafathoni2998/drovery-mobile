import * as SecureStore from 'expo-secure-store';
import { favoriteApi } from '@/features/favorites/services/favoriteApi';
import { api } from '@/services/api/apiClient';

jest.mock('@/services/api/apiClient', () => ({ api: { post: jest.fn() } }));

describe('favoriteApi.orderFromFavorite', () => {
  it('orders from the template and keeps the handoff code on this phone', async () => {
    const created = { id: 'd-9', handoffCode: '482913' };
    (api.post as jest.Mock).mockResolvedValue(created);

    await expect(favoriteApi.orderFromFavorite('f-1')).resolves.toBe(created);

    expect(api.post).toHaveBeenCalledWith('/favorites/f-1/order', undefined);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('drovery_handoff_d-9', '482913');
  });
});
