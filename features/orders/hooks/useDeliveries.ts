import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import type { DeliveryQueryParams } from '@/services/api/types';
import { usePages } from '@/hooks/usePages';

const PER_PAGE = 20;

/** The deliveries of a tab. The list used to stop after the first twenty, without a word. */
export function useDeliveries({ status, q, sort }: Pick<DeliveryQueryParams, 'status' | 'q' | 'sort'>) {
  const { first, ...pages } = usePages(
    (page) => deliveryApi.list({ status, q, sort, page, limit: PER_PAGE }),
    PER_PAGE,
    JSON.stringify([status, q, sort]),
  );
  return { ...pages, isKnown: !!first };
}
