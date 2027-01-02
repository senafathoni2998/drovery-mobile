import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { useLoaded } from '@/hooks/useLoaded';

const SHOWN = 5;

/**
 * The deliveries that are under way: the ones furthest along, and how many there are. Somebody
 * with thirty of them was told five, and the drone at the door could be one of the others.
 */
export function useActiveDeliveries() {
  const { data, ...rest } = useLoaded(() =>
    deliveryApi.list({ status: 'current', sort: 'progress', limit: SHOWN }),
  );
  return { data: data?.items ?? [], total: data?.total ?? 0, isKnown: !!data, ...rest };
}
