import { useCallback, useEffect, useRef, useState } from 'react';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { clearHandoffCode } from '@/features/delivery/services/handoffCodeStore';
import {
  isStatusChange,
  mergeTrackingUpdate,
} from '@/features/delivery/services/deliveryTrackingMerge';
import { t } from "@/i18n";
import { presentLocalNotification } from '@/services/notifications/push';
import { statusMeta } from '@/services/deliveryStatus';
import { useInView } from '@/hooks/useInView';
import {
  openTracking,
  type TrackingCallbacks,
  type TrackingConnection,
  type TrackingUpdate,
} from '@/services/api/trackingSocket';
import type { ApiDelivery, DeliveryStatus } from '@/services/api/types';

const POLL_INTERVAL_MS = 4000;

const STATUS_MESSAGE: Record<DeliveryStatus, string> = {
  get SCHEDULED() { return t("Your delivery is scheduled."); },
  get PENDING() { return t("Your delivery request has been received."); },
  get CONFIRMED() { return t("Your delivery has been confirmed."); },
  get DRONE_ASSIGNED() { return t("A drone has been assigned to your delivery."); },
  get PICKUP_IN_PROGRESS() { return t("The drone is heading to the pickup location."); },
  get IN_TRANSIT() { return t("Your package is on its way! 🚁"); },
  get AWAITING_HANDOFF() { return t("The drone has arrived — confirm the handoff to receive it."); },
  get DELIVERED() { return t("Your package has been delivered. 🎉"); },
  get CANCELED() { return t("Your delivery has been canceled."); },
  get RETURNING() { return t("The drone is returning your package to base."); },
  get DELIVERY_FAILED() { return t("Your delivery could not be completed."); },
  get RETURNED_TO_BASE() { return t("Your package has been returned to base."); },
};

/**
 * Loads a delivery and keeps it live for as long as the screen is in view. WS-PRIMARY /
 * POLL-FALLBACK: while a tracking socket is connected+subscribed, position/status frames are
 * merged in place (zero HTTP); if the socket is unavailable or drops past its reconnect
 * budget, the hook falls back to the proven 4s getById poll so tracking never
 * goes dark. A genuine status transition fires a local notification (never on
 * first load); polling/socket both stop once the delivery reaches a terminal
 * status. The socket is owned per hook instance and torn down on unmount/id-change.
 *
 * The socket only tells what changes from now on. So the delivery is loaded as well every time
 * that the screen comes into view, and every time that the socket is subscribed.
 */
export function useDeliveryTracking(id: string | undefined) {
  const inView = useInView();
  const [data, setData] = useState<ApiDelivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const connRef = useRef<TrackingConnection | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // prevStatusRef drives notify de-dup; statusRef lets timers/teardown decide
  // when to stop; dataRef is the synchronous merge base (no stale closure).
  const prevStatusRef = useRef<DeliveryStatus | null>(null);
  const statusRef = useRef<DeliveryStatus | null>(null);
  const dataRef = useRef<ApiDelivery | null>(null);
  const mountedRef = useRef(true);
  // The currently-subscribed id. An async getById captures its request id and
  // compares against this on resolution, so a response that arrives AFTER the id
  // switched (mountedRef alone can't tell "unmounted" from "a newer mount") is
  // dropped instead of stomping the new delivery's data.
  const idRef = useRef(id);
  // Every getById is numbered, so that a slow answer cannot undo what was learnt after it was
  // asked for: the last number given out, and the last one that is out of date.
  const askedRef = useRef(0);
  const outdatedRef = useRef(0);
  // Cross-handshake guard: a 1008 → refresh-token → re-open may only happen once
  // before we give up on the socket and poll (prevents a 1008→getById→1008 loop).
  const auth1008DidReconcileRef = useRef(false);

  // The SINGLE place prevStatusRef is read/advanced, so the WS push, the
  // getById after it, and the fallback poll all de-dup through it.
  const notifyOnStatusTransition = useCallback(
    (nextStatus: DeliveryStatus, deliveryId: string) => {
      if (
        prevStatusRef.current !== null &&
        prevStatusRef.current !== nextStatus
      ) {
        void presentLocalNotification(
          statusMeta(nextStatus).label,
          STATUS_MESSAGE[nextStatus] ?? t("Your delivery status has updated."),
          { deliveryId, status: nextStatus },
        );
      }
      prevStatusRef.current = nextStatus;
    },
    [],
  );

  const stopPoll = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const applyTerminalIfNeeded = useCallback(
    (status: DeliveryStatus, deliveryId: string) => {
      statusRef.current = status;
      if (statusMeta(status).terminal) {
        // Settled — drop the cached handoff code and shut down both sources.
        void clearHandoffCode(deliveryId);
        connRef.current?.close();
        connRef.current = null;
        stopPoll();
      }
    },
    [stopPoll],
  );

  const fetchTracking = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!id) return;
      const reqId = id; // resolution that crosses an id-switch is stale → drop
      const asked = ++askedRef.current;
      const silent = opts?.silent ?? false;
      try {
        if (!silent && mountedRef.current) setLoading(true);
        if (mountedRef.current) setError(null);
        const result = await deliveryApi.getById(reqId);
        if (!mountedRef.current || idRef.current !== reqId) return;
        if (asked <= outdatedRef.current) return;
        outdatedRef.current = asked;
        notifyOnStatusTransition(result.status, result.id);
        statusRef.current = result.status;
        dataRef.current = result; // keep the merge base in sync (critical)
        setData(result);
        if (statusMeta(result.status).terminal)
          applyTerminalIfNeeded(result.status, result.id);
      } catch (err) {
        if (mountedRef.current && idRef.current === reqId)
          setError(err instanceof Error ? err.message : t("Failed to load tracking"));
      } finally {
        if (!silent && mountedRef.current && idRef.current === reqId) setLoading(false);
      }
    },
    [id, notifyOnStatusTransition, applyTerminalIfNeeded],
  );

  const startPoll = useCallback(() => {
    if (pollRef.current || !id) return;
    pollRef.current = setInterval(() => {
      if (statusRef.current && statusMeta(statusRef.current).terminal) {
        stopPoll();
        return;
      }
      void fetchTracking({ silent: true });
    }, POLL_INTERVAL_MS);
  }, [id, fetchTracking, stopPoll]);

  const handlePush = useCallback(
    (u: TrackingUpdate) => {
      if (!mountedRef.current || !id) return;
      const before = dataRef.current;
      if (before === null) {
        // Nothing to merge it into, and the answer that is on its way can be from before it.
        if (u.status !== undefined) void fetchTracking({ silent: true });
        return;
      }
      const next = mergeTrackingUpdate(before, u);
      if (next === before) return; // referential no-op
      dataRef.current = next;
      setData(next); // immediate marker glide
      if (isStatusChange(before, u) && u.status !== undefined) {
        outdatedRef.current = askedRef.current;
        notifyOnStatusTransition(u.status, id);
        applyTerminalIfNeeded(u.status, id);
        // One authoritative getById, to backfill eta/proof/payment/failureReason the push omits.
        void fetchTracking({ silent: true });
      }
    },
    [id, notifyOnStatusTransition, applyTerminalIfNeeded, fetchTracking],
  );

  // For what the customer just did on the screen: they know, so it is not announced.
  const refetch = useCallback(() => {
    prevStatusRef.current = null;
    return fetchTracking();
  }, [fetchTracking]);

  useEffect(() => {
    if (!inView) return;
    mountedRef.current = true;
    // `active` is captured fresh per effect run and flipped false in THIS run's
    // cleanup. Unlike the shared mountedRef, it lets a stale-closure callback
    // tell "my effect instance was torn down" from "a newer instance mounted",
    // so a suspended onAuthFailed can't resurrect a socket for the old delivery.
    let active = true;
    // Reset per-delivery tracking when (re)subscribing.
    if (idRef.current !== id) {
      idRef.current = id;
      statusRef.current = null;
      dataRef.current = null;
    }
    prevStatusRef.current = null; // what changed while nobody looked is shown, not announced
    auth1008DidReconcileRef.current = false;

    // Full fetch: seeds data + primes prevStatusRef (so a WS push can't
    // false-notify) and warms the access token via apiClient's 401-refresh.
    void fetchTracking({ silent: dataRef.current !== null });

    if (!id) {
      // No delivery to track — settle the public state so a consumer gating a
      // spinner on `loading` doesn't hang forever.
      if (mountedRef.current) {
        setLoading(false);
        setData(null);
        setError(null);
      }
      return () => {
        active = false;
        mountedRef.current = false;
      };
    }

    const callbacks: TrackingCallbacks = {
      onSubscribed: () => {
        if (!active) return;
        stopPoll(); // socket is authoritative — no dual sources
        void fetchTracking({ silent: true }); // for what changed before
      },
      onUpdate: (u) => {
        if (active) handlePush(u);
      },
      onUnavailable: () => {
        if (!active) return;
        startPoll();
      },
      onAuthFailed: async () => {
        if (!active) return;
        if (auth1008DidReconcileRef.current) {
          startPoll();
          return;
        }
        auth1008DidReconcileRef.current = true;
        const owned = connRef.current; // the handle this callback owns
        // getById → apiClient refreshes the token → SecureStore now fresh.
        await fetchTracking({ silent: true });
        // Dropped if the effect was torn down / the delivery switched, or the
        // handle was swapped out from under us, or the delivery already settled
        // during the refresh (terminal already closed both sources).
        if (!active || connRef.current !== owned) return;
        if (statusRef.current && statusMeta(statusRef.current).terminal) return;
        connRef.current?.close();
        connRef.current = openTracking({ deliveryId: id, callbacks });
      },
    };
    if (!statusRef.current || !statusMeta(statusRef.current).terminal) {
      connRef.current = openTracking({ deliveryId: id, callbacks });
    }

    return () => {
      active = false;
      mountedRef.current = false;
      connRef.current?.close();
      connRef.current = null;
      stopPoll();
    };
  }, [id, inView, fetchTracking, startPoll, handlePush, stopPoll]);

  return { data, loading, error, refetch };
}
