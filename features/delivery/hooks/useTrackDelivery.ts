import { useCallback, useState } from 'react';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { reasonOf } from '@/hooks/useLoaded';
import { t } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import type { ApiDelivery } from '@/services/api/types';

/** Looks up a delivery by the number that is on it. */
export function useTrackDelivery() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const track = useCallback(async (trackingId: string): Promise<ApiDelivery | null> => {
    setLoading(true);
    setError(null);
    try {
      return await deliveryApi.track(trackingId);
    } catch (reason) {
      // Only the server can say that there is none. Without an answer it may well be there.
      setError(
        reason instanceof ApiError && reason.status === 404
          ? t('No delivery found with that tracking ID.')
          : reasonOf(reason),
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { loading, error, track, clearError };
}
