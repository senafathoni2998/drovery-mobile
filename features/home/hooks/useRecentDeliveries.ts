import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { useLoaded } from '@/hooks/useLoaded';

/** The deliveries that arrived last. */
export function useRecentDeliveries() {
  const { data, ...rest } = useLoaded(() => deliveryApi.getRecent());
  return { data: data ?? [], ...rest };
}
