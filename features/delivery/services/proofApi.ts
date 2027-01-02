import { api } from '@/services/api/apiClient';
import type { ApiProofOfDelivery } from '@/services/api/types';

/** What the customer adds. Where, when and to whom is recorded at the handoff. */
export interface SubmitProofBody {
  photoBase64?: string;
  notes?: string;
}

export const proofApi = {
  submit(deliveryId: string, body: SubmitProofBody) {
    return api.post<ApiProofOfDelivery>(`/deliveries/${deliveryId}/proof`, body);
  },

  get(deliveryId: string) {
    return api.get<ApiProofOfDelivery>(`/deliveries/${deliveryId}/proof`);
  },
};
