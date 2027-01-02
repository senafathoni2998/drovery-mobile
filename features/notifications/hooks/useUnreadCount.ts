import { useCallback, useEffect, useState } from 'react';
import { useInView } from '@/hooks/useInView';
import { notificationApi } from '../services/notificationApi';

/** Counts again every time the screen comes into view: they are read on another one. */
export function useUnreadCount() {
  const inView = useInView();
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      setLoading(true);
      const result = await notificationApi.getUnreadCount();
      setCount(result.count);
    } catch {
      // keep previous count on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (inView) fetch(); }, [inView, fetch]);

  return { count, loading, refetch: fetch };
}
