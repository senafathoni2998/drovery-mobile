import { useCallback, useEffect, useRef, useState } from 'react';
import { reasonOf, useLoaded } from './useLoaded';

interface Page {
  items: { id: string }[];
  /** How many there are in all. */
  total: number;
}

/** What came after the first page. Only good for as long as `of` is still the first page. */
interface More<Item> {
  of: unknown;
  items: Item[];
  pages: number;
  isLast: boolean;
  error: string | null;
}

/**
 * Loads a long list page by page, and again from the start when `question` changes (see
 * useLoaded). `first` is the whole first answer, for what comes with it.
 *
 * `refetch` starts again with the first page. That is what a list needs when it comes back into
 * view: what is new is at the top.
 */
export function usePages<P extends Page>(
  load: (page: number) => Promise<P>,
  perPage: number,
  question = '',
) {
  type Item = P['items'][number];
  const { data: first, error, loading, refetch } = useLoaded(() => load(1), question);
  const [held, setHeld] = useState<More<Item>>();
  const [loadingMore, setLoadingMore] = useState(false);
  const isBusy = useRef(false);

  const more: More<Item> =
    held?.of === first && held ? held : { of: first, items: [], pages: 1, isLast: false, error: null };
  const items: Item[] = first ? [...first.items, ...more.items] : [];
  const total = first?.total ?? 0;
  const hasMore = !more.isLast && items.length < total;

  const loadMore = async () => {
    if (!first || !hasMore || loading || isBusy.current) return;
    isBusy.current = true;
    setLoadingMore(true);
    try {
      const page = more.pages + 1;
      const next = await load(page);
      // Something new at the top moves the others down, and then one of them comes twice.
      const known = new Set(items.map((item) => item.id));
      setHeld({
        of: first,
        items: [...more.items, ...next.items.filter((item) => !known.has(item.id))],
        pages: page,
        isLast: next.items.length < perPage,
        error: null,
      });
    } catch (failure) {
      setHeld({ ...more, error: reasonOf(failure) });
    } finally {
      isBusy.current = false;
      setLoadingMore(false);
    }
  };
  // The same function for as long as the screen is there, for lists that hold on to it.
  const latest = useRef(loadMore);
  useEffect(() => {
    latest.current = loadMore;
  });
  const stable = useCallback(() => latest.current(), []);

  return {
    first,
    items,
    total,
    error,
    loading,
    refetch,
    hasMore,
    loadMore: stable,
    loadingMore,
    moreError: more.error,
  };
}
