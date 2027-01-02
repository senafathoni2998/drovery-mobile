import { api } from '@/services/api/apiClient';
import type {
  ApiCreatedDelivery,
  ApiDelivery,
  CreateDeliveryDto,
  DeliveryQueryParams,
  PaginatedResponse,
} from '@/services/api/types';
import { keepHandoffCode } from './handoffCodeStore';

function buildQuery(params: Record<string, unknown>): string {
  const entries = Object.entries(params).filter(([, v]) => v != null && v !== '');
  if (entries.length === 0) return '';
  return '?' + entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
}

export const deliveryApi = {
  create(data: CreateDeliveryDto) {
    // Response carries the one-time plaintext handoffCode (see ApiCreatedDelivery).
    return api.post<ApiCreatedDelivery>('/deliveries', data).then(keepHandoffCode);
  },

  // Finalize a delivery awaiting handoff by submitting the recipient's 6-digit
  // code → DELIVERED. A wrong one is an ApiError with the code HANDOFF_INVALID_CODE.
  confirmHandoff(id: string, code: string) {
    return api.post<ApiDelivery>(`/deliveries/${id}/confirm-handoff`, { code });
  },

  // Replaces the handoff code when it is not on this phone. The one before stops working.
  async newHandoffCode(id: string) {
    const { handoffCode } = await api.post<{ handoffCode: string }>(`/deliveries/${id}/handoff-code`);
    await keepHandoffCode({ id, handoffCode });
    return handoffCode;
  },

  list(params: DeliveryQueryParams = {}) {
    return api.get<PaginatedResponse<ApiDelivery>>(`/deliveries${buildQuery(params as Record<string, unknown>)}`);
  },

  getActive() {
    return api.get<ApiDelivery[]>('/deliveries/active');
  },

  getRecent() {
    return api.get<ApiDelivery[]>('/deliveries/recent');
  },

  getById(id: string) {
    return api.get<ApiDelivery>(`/deliveries/${id}`);
  },

  track(trackingId: string) {
    return api.get<ApiDelivery>(`/deliveries/track?trackingId=${encodeURIComponent(trackingId)}`);
  },

  cancel(id: string) {
    return api.post<ApiDelivery>(`/deliveries/${id}/cancel`);
  },

  // Clone a past delivery into a new one. Both pickup fields omitted → immediate (now).
  reorder(id: string, body?: { pickupDate?: string; pickupTime?: string }) {
    return api.post<ApiCreatedDelivery>(`/deliveries/${id}/reorder`, body ?? {}).then(keepHandoffCode);
  },
};
