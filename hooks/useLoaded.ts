import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';

export interface Loaded<T> {
  /** Undefined until it was there once. So "nothing" and "not known" are not the same. */
  data: T | undefined;
  /** Why the last try failed. The data of before stays, and may be out of date. */
  error: string | null;
  loading: boolean;
  refetch: () => Promise<void>;
}

/** What to tell about a failure: the words of the server or of the phone. */
export function reasonOf(failure: unknown): string {
  return failure instanceof Error ? failure.message : t('Something went wrong. Please try again.');
}

/**
 * Loads something for a screen, when it opens and whenever `question` changes: what is asked for,
 * like the tab and the search. The last one counts, so an answer to an earlier one that comes in
 * late is dropped, and nothing of one tab is ever shown under another.
 */
export function useLoaded<T>(load: () => Promise<T>, question = ''): Loaded<T> {
  const [answer, setAnswer] = useState<{ question: string; data?: T; error: string | null }>();
  const [isAsking, setIsAsking] = useState(true);
  const asked = useRef(0);

  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });

  const refetch = useCallback(async () => {
    const mine = ++asked.current;
    setIsAsking(true);
    try {
      const data = await latest.current();
      if (mine !== asked.current) return;
      setAnswer({ question, data, error: null });
    } catch (failure) {
      if (mine !== asked.current) return;
      setAnswer((before) => ({
        question,
        data: before?.question === question ? before.data : undefined,
        error: reasonOf(failure),
      }));
    }
    setIsAsking(false);
  }, [question]);

  useEffect(() => {
    void refetch();
    return () => {
      asked.current += 1;
    };
  }, [refetch]);

  const isAnswered = answer?.question === question;
  return {
    data: isAnswered ? answer.data : undefined,
    error: isAnswered ? answer.error : null,
    loading: isAsking || !isAnswered,
    refetch,
  };
}
