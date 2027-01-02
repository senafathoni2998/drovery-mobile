import { api } from '@/services/api/apiClient';

// ── Types (mirror FavoriteResponseDto / CreateFavoriteDto) ──

export interface Favorite {
  id: string;
  userId: string;
  label: string;

  fromAddress: string;
  toAddress: string;
  fromLat: number | null;
  fromLng: number | null;
  toLat: number | null;
  toLng: number | null;

  receiver: string;
  receiverPhone?: string | null;
  packages: string;
  packageSize: string;
  packageWeight: number;
  packageTypes: string[];

  createdAt: string;
  updatedAt: string;
}

export interface CreateFavoriteInput {
  label: string;
  // The past delivery to snapshot as a reusable template.
  deliveryId: string;
}

// ── Service ───────────────────────────────────────────────────────────────────

export const favoriteApi = {
  list() {
    return api.get<Favorite[]>('/favorites');
  },

  create(data: CreateFavoriteInput) {
    return api.post<Favorite>('/favorites', data);
  },

  remove(id: string) {
    return api.delete<void>(`/favorites/${id}`);
  },
};
