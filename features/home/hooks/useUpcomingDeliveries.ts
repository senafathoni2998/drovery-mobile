import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { useLoaded } from '@/hooks/useLoaded';

const SHOWN = 3;

/** The deliveries that are planned for later, the next one first. */
export function useUpcomingDeliveries() {
  const { data, ...rest } = useLoaded(() => deliveryApi.list({ status: 'scheduled', limit: SHOWN }));
  return { data: data?.items ?? [], total: data?.total ?? 0, ...rest };
}
