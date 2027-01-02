import { useCallback, useEffect, useRef, useState } from 'react';
import { ticketsApi, type Message } from '@/features/support/services/ticketsApi';
import { openSupportChat, type SupportConnection } from '@/features/support/services/supportSocket';
import { useInView } from '@/hooks/useInView';
import { reasonOf } from '@/hooks/useLoaded';

/** How often to ask for new messages while the live connection is down. */
const POLL_INTERVAL_MS = 10_000;

/** Adds messages by their id, in the order of the talk: the same one can come in several ways. */
function merge(held: Message[], incoming: Message[]): Message[] {
  const byId = new Map(held.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * The talk of one support ticket, kept up to date for as long as the screen is in view.
 *
 * The live connection only brings messages in. What the customer writes goes out as a request
 * that is answered, so the screen knows whether it arrived. It used to go out over the live
 * connection, and was lost without a word while that was being restored.
 */
export function useTicketThread(ticketId: string) {
  const inView = useInView();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isKnown, setIsKnown] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heldRef = useRef(0);
  const hasEarlierRef = useRef(false);

  const add = useCallback((incoming: Message[]) => {
    setMessages((held) => {
      const next = merge(held, incoming);
      heldRef.current = next.length;
      return next;
    });
  }, []);

  /** The newest messages, with the ones that came while nobody listened. */
  const refresh = useCallback(async () => {
    try {
      const page = await ticketsApi.getMessages(ticketId);
      add(page.messages);
      if (!hasEarlierRef.current) setHasMore(page.hasMore);
      setIsKnown(true);
      setError(null);
    } catch (failure) {
      setError(reasonOf(failure));
    } finally {
      setLoading(false);
    }
  }, [ticketId, add]);

  useEffect(() => {
    if (!ticketId) {
      setLoading(false);
      return;
    }
    if (!inView) return;
    let active = true;
    let connection: SupportConnection | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;
    let hasRetried = false;

    const stopPolling = () => {
      if (poll) clearInterval(poll);
      poll = null;
    };
    const startPolling = () => {
      if (active) poll ??= setInterval(() => void refresh(), POLL_INTERVAL_MS);
    };
    const connect = () => {
      if (!active) return;
      connection = openSupportChat({
        ticketId,
        callbacks: {
          // Also each time that it is restored. It only brings what comes from now on.
          onSubscribed: () => {
            stopPolling();
            void refresh();
          },
          onMessage: (message) => {
            if (message.ticketId === ticketId) add([message]);
          },
          onAuthFailed: () => {
            connection?.close();
            if (hasRetried) return startPolling();
            hasRetried = true;
            // A request renews the session when it has to. The connection cannot do that.
            void refresh().then(connect);
          },
          onUnavailable: startPolling,
        },
      });
    };
    void refresh().then(connect);

    return () => {
      active = false;
      stopPolling();
      connection?.close();
    };
  }, [ticketId, inView, refresh, add]);

  const loadEarlier = useCallback(async () => {
    setLoadingEarlier(true);
    try {
      // Everything that is held is newer than what is asked for.
      const page = await ticketsApi.getMessages(ticketId, heldRef.current);
      hasEarlierRef.current = true;
      add(page.messages);
      setHasMore(page.hasMore);
      setError(null);
    } catch (failure) {
      setError(reasonOf(failure));
    } finally {
      setLoadingEarlier(false);
    }
  }, [ticketId, add]);

  /** Rejects when the message did not arrive, with the reason. */
  const send = useCallback(
    async (content: string) => add([await ticketsApi.sendMessage(ticketId, content.trim())]),
    [ticketId, add],
  );

  return { messages, isKnown, hasMore, loading, loadingEarlier, error, refetch: refresh, loadEarlier, send };
}
