import { useCallback, useState } from 'react';
import { useLoaded } from '@/hooks/useLoaded';
import { notificationApi } from '../services/notificationApi';

const ALL = 'all';

/** The notifications of this customer. `data` is undefined while it is not known, which is not none. */
export function useNotifications() {
  const { data: loaded, error, loading, refetch } = useLoaded(() => notificationApi.getAll());
  // What was read since then, until the list is loaded again.
  const [read, setRead] = useState<{ of: unknown; ids: string[] }>({ of: null, ids: [] });
  const ids = read.of === loaded ? read.ids : [];

  const data = loaded?.map((n) => (ids.includes(n.id) || ids.includes(ALL) ? { ...n, read: true } : n));

  const mark = useCallback(
    async (id: string, send: Promise<unknown>) => {
      try {
        await send;
        setRead((prev) => ({ of: loaded, ids: [...(prev.of === loaded ? prev.ids : []), id] }));
      } catch {
        // It stays unread, and can be opened again.
      }
    },
    [loaded],
  );
  const markAsRead = useCallback((id: string) => mark(id, notificationApi.markAsRead(id)), [mark]);
  const markAllAsRead = useCallback(() => mark(ALL, notificationApi.markAllAsRead()), [mark]);

  return { data, loading, error, refetch, markAsRead, markAllAsRead };
}
