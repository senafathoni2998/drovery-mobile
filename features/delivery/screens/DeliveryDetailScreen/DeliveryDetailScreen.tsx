import { MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  DetailRow,
  Notice,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { colors, commonStyles, palette, radius, textStyles } from "@/styles/common";
import {
  failureReasonMessage,
  statusMeta,
} from "@/services/deliveryStatus";
import { deliveryApi } from "../../services/deliveryApi";
import { useDelivery } from "../../hooks/useDelivery";
import { clearHandoffCode } from "../../services/handoffCodeStore";
import { HandoffConfirmCard } from "./components/HandoffConfirmCard";
import { RateDeliverySheet } from "../../components/RateDeliverySheet";
import { RouteBlock } from "../../components/RouteBlock";
import {
  deliverySteps,
  type Delivery,
} from "./DeliveryDetailScreen.types";
import { FooterActions } from "./components/FooterActions";
import { StepItem } from "./components/StepItem";
import { deliveryTime, expectedArrival, formatMoment, formatPickup } from "../../utils/deliveryTime";

// Mirrors the backend: only these statuses can be canceled.
const CANCELABLE_STATUSES = ["SCHEDULED", "PENDING", "CONFIRMED"];

const PAYMENT_LABEL: Record<string, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  COMPLETED: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

// ==================== MAIN COMPONENT ====================
export function DeliveryDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { data: apiDelivery, loading, error, refetch } = useDelivery(params.id);
  const [canceling, setCanceling] = useState(false);
  const [reordering, setReordering] = useState(false);

  // The photo is taken on a screen of its own, and a delivery moves on while the map is open.
  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  // Once the delivery settles, drop the cached handoff code (spent or moot) so a
  // stale secret doesn't linger on the device.
  const settledId =
    apiDelivery && statusMeta(apiDelivery.status).terminal ? apiDelivery.id : null;
  useEffect(() => {
    if (settledId) void clearHandoffCode(settledId);
  }, [settledId]);

  const canCancel =
    !!apiDelivery && CANCELABLE_STATUSES.includes(apiDelivery.status);

  const handleCancel = () => {
    if (!apiDelivery) return;
    Alert.alert(
      "Cancel delivery?",
      "This will cancel the delivery and recall the drone. This cannot be undone.",
      [
        { text: "Keep delivery", style: "cancel" },
        {
          text: "Cancel delivery",
          style: "destructive",
          onPress: async () => {
            try {
              setCanceling(true);
              await deliveryApi.cancel(apiDelivery.id);
              await refetch();
              Alert.alert("Delivery canceled", "Your delivery has been canceled.");
            } catch (err) {
              Alert.alert(
                "Couldn't cancel",
                err instanceof Error ? err.message : "Please try again.",
              );
            } finally {
              setCanceling(false);
            }
          },
        },
      ],
    );
  };

  const handleReorder = async () => {
    if (!apiDelivery) return;
    try {
      setReordering(true);
      const created = await deliveryApi.reorder(apiDelivery.id);
      router.replace({
        pathname: "/delivery-detail",
        params: { id: created.id },
      });
    } catch (err) {
      Alert.alert(
        "Couldn't reorder",
        err instanceof Error ? err.message : "Please try again.",
      );
    } finally {
      setReordering(false);
    }
  };

  const delivery: Delivery = apiDelivery
    ? {
        id: apiDelivery.trackingId,
        status: statusMeta(apiDelivery.status).label,
        from: apiDelivery.fromAddress,
        to: apiDelivery.toAddress,
        sender: "You",
        receiver: apiDelivery.receiver,
        pickupAt: formatPickup(apiDelivery),
        pkg: {
          name: apiDelivery.packages,
          size: apiDelivery.packageSize,
          weight: `${apiDelivery.packageWeight} kg`,
        },
      }
    : {
        id: "",
        status: "",
        from: "",
        to: "",
        sender: "",
        receiver: "",
        pickupAt: "",
        pkg: { name: "", size: "", weight: "" },
      };

  const meta = apiDelivery ? statusMeta(apiDelivery.status) : null;
  const CURRENT_STEP_INDEX = meta ? meta.step : 0;
  const canceled = meta?.kind === "canceled";
  // Ended without arriving: canceled, failed or returned. Not the green of a delivery that is
  // on its way or has made it.
  const ended = !!meta?.terminal && meta.kind !== "success";
  const offTrack = ended || !!meta?.exception;

  const payment = apiDelivery?.payment ?? null;
  const uncharged =
    canceled && (!payment || payment.status === "PENDING" || payment.status === "FAILED");
  // No amount: support can refund a part of the price, and the payment does not say how much.
  const moneyNote =
    payment?.status === "REFUNDED"
      ? "Your refund is in your Drovery wallet."
      : uncharged
        ? "You were not charged."
        : canceled
          ? "Your payment has not been returned yet. Please contact support."
          : null;
  const offTrackNote = [
    canceled
      ? "This delivery is not going ahead."
      : failureReasonMessage(apiDelivery?.failureReason),
    moneyNote,
  ]
    .filter(Boolean)
    .join(" ");
  const paymentLabel = uncharged
    ? "Not charged"
    : payment
      ? PAYMENT_LABEL[payment.status] ?? payment.status
      : "Pending";
  const paymentAmount = payment?.amount ?? apiDelivery?.estimatedPrice ?? 0;
  const paymentTone = uncharged
    ? "neutral"
    : payment?.status === "COMPLETED"
      ? "success"
      : payment?.status === "FAILED"
        ? "danger"
        : "warning";

  const when = apiDelivery ? deliveryTime(apiDelivery) : null;
  const arrival = apiDelivery ? expectedArrival(apiDelivery) : null;

  const proof = apiDelivery?.proofOfDelivery ?? null;

  // Not while it is loaded again: that would also lose the place on the page.
  if (loading && apiDelivery?.id !== params.id) {
    return (
      <View style={commonStyles.container}>
        <ScreenHeader title="Delivery detail" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
        </View>
      </View>
    );
  }

  // Only show the full-screen error when there is NO data to render. A refetch
  // that fails *after* a successful confirm (we already hold a delivery) should
  // keep the last-good view, not wipe it to an error card. Gating on !apiDelivery
  // (rather than error && !apiDelivery) also covers the id-undefined path, where
  // the hook settles with data=null AND error=null — which would otherwise fall
  // through to an unguarded apiDelivery.status deref below.
  if (!apiDelivery) {
    return (
      <View style={commonStyles.container}>
        <ScreenHeader title="Delivery detail" />
        <View style={styles.errorPage}>
          <Notice tone="error" icon="alert-circle-outline">
            {error ?? "Delivery not found"}
          </Notice>
          <Text style={styles.errorId}>id: {params.id ?? "undefined"}</Text>
        </View>
      </View>
    );
  }

  const handleTrackMap = () => {
    router.push({ pathname: "/track-on-map", params: { id: params.id } });
  };
  const handleContactSupport = () => {
    router.push("/help-support");
  };
  const handleAction = (workflowId: string) => {
    // apiDelivery.id, NOT delivery.id. The view-model above sets
    // `id: apiDelivery.trackingId` for display, so `delivery.id` is the 8-char
    // tracking code — while the workflow + QR endpoints key on the delivery UUID
    // (backend assertOwnedDelivery). Passing the display id made every step
    // completion 404, and the screen swallowed the error and drew a green tick.
    router.push({
      pathname: "/workflow",
      params: { workflowId, deliveryId: apiDelivery?.id ?? "" },
    });
  };

  return (
    <View style={commonStyles.container}>
      <ScreenHeader title="Delivery detail" />
      <ScreenScroll
        testID="delivery-detail-scroll"
        contentContainerStyle={commonStyles.screenContent}
      >
        {/* Summary: status, package and when it arrives */}
        <View testID="delivery-hero" style={[styles.hero, ended && styles.heroEnded]}>
          <View style={styles.heroTop}>
            <View style={styles.statusPill}>
              <View style={[styles.statusDot, offTrack && { backgroundColor: meta.color }]} />
              <Text numberOfLines={1} style={[styles.statusPillText, offTrack && { color: meta.color }]}>
                {delivery.status}
              </Text>
            </View>
            <Text style={styles.heroId}>ID {delivery.id}</Text>
          </View>
          <Text accessibilityRole="header" style={styles.heroTitle}>
            {delivery.pkg.name}
          </Text>
          {/* A canceled delivery has no arrival to wait for and no flight to follow. */}
          {canceled ? null : (
            <View style={styles.heroBottom}>
              {when ? (
                <View style={styles.heroArrival}>
                  <Text style={styles.heroLabel}>{when.label}</Text>
                  <Text style={styles.heroTime}>{when.time}</Text>
                </View>
              ) : null}
              <Button
                label="Track on map"
                variant="onPrimary"
                size="sm"
                icon="map-outline"
                onPress={handleTrackMap}
                style={styles.heroButton}
              />
            </View>
          )}
        </View>

        {/* Why a canceled / returning / failed / returned delivery did not arrive */}
        {meta && offTrack && (
          <View style={[styles.exceptionBanner, { backgroundColor: meta.bg }]}>
            <MaterialIcons
              name={
                canceled
                  ? "block"
                  : meta.kind === "failed"
                    ? "error-outline"
                    : meta.kind === "returned"
                      ? "home"
                      : "undo"
              }
              size={22}
              color={meta.color}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.exceptionTitle, { color: meta.color }]}>
                {delivery.status}
              </Text>
              {offTrackNote ? (
                <Text style={[styles.exceptionText, { color: meta.color }]}>
                  {offTrackNote}
                </Text>
              ) : null}
            </View>
          </View>
        )}

        {/* Status. A canceled delivery takes none of the steps still to come. */}
        {canceled ? null : (
          <Card>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Status
            </Text>
            {deliverySteps(delivery.pickupAt).map((step, index, steps) => {
              // On an exception (returning/failed/returned) NO step is "current":
              // the red/amber banner above carries the narrative, and marking a
              // happy-path step "current" would show an in-progress mark
              // AND surface its action button (e.g. "Unload Package" on a
              // failed delivery). StepItem gates its action on state==="current".
              const state: "done" | "current" | "upcoming" = meta?.exception
                ? index < CURRENT_STEP_INDEX
                  ? "done"
                  : "upcoming"
                : index < CURRENT_STEP_INDEX
                  ? "done"
                  : index === CURRENT_STEP_INDEX
                    ? "current"
                    : "upcoming";
              return (
                <StepItem
                  key={step.title}
                  step={step}
                  index={index}
                  state={state}
                  isLast={index === steps.length - 1}
                  onAction={handleAction}
                  // At AWAITING_HANDOFF the confirm card below is the single primary
                  // action — suppress the step's "Unload Package" workflow CTA.
                  hideAction={
                    apiDelivery.status === "AWAITING_HANDOFF" &&
                    index === CURRENT_STEP_INDEX
                  }
                />
              );
            })}
          </Card>
        )}

        {/* Recipient handoff — finalize the delivery with the 6-digit code */}
        {apiDelivery.status === "AWAITING_HANDOFF" && (
          <HandoffConfirmCard
            deliveryId={apiDelivery.id}
            toAddress={apiDelivery.toAddress}
            onConfirmed={refetch}
          />
        )}

        {/* Details */}
        <Card style={styles.detailsCard}>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            Details
          </Text>
          <RouteBlock from={delivery.from} to={delivery.to} />
          <View style={styles.rows}>
            <DetailRow first label="Sender" value={delivery.sender} />
            <DetailRow label="Receiver" value={delivery.receiver} />
            <DetailRow label="Pickup date" value={delivery.pickupAt} />
            {arrival ? (
              <DetailRow label="Estimated date" value={formatMoment(arrival)} />
            ) : null}
            <DetailRow
              label="Package"
              value={
                <>
                  <Text style={styles.rowValue}>{delivery.pkg.name}</Text>
                  <Text style={styles.rowSubValue}>
                    {`${delivery.pkg.size}, ${delivery.pkg.weight}`}
                  </Text>
                </>
              }
            />
            <DetailRow
              label="Payment"
              value={
                <View style={styles.paymentValue}>
                  <Chip label={paymentLabel} tone={paymentTone} />
                  <Text style={styles.rowValue}>{`$${paymentAmount.toFixed(2)}`}</Text>
                </View>
              }
            />
          </View>
        </Card>

        {/* Proof of Delivery */}
        {proof && (
          <Card style={styles.proofCard}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              Proof of Delivery
            </Text>
            {proof.photoUrl && (
              <Image
                source={{ uri: proof.photoUrl }}
                style={styles.proofPhoto}
                contentFit="cover"
                transition={200}
                accessibilityLabel="Delivery photo"
              />
            )}
            <View style={styles.proofMetaRow}>
              <MaterialIcons name="schedule" size={16} color={palette.inkMuted} />
              <Text style={styles.proofMetaText}>
                Delivered {new Date(proof.capturedAt).toLocaleString()}
              </Text>
            </View>
            {!!proof.recipientName && (
              <View style={styles.proofMetaRow}>
                <MaterialIcons name="person" size={16} color={palette.inkMuted} />
                <Text style={styles.proofMetaText}>Received by {proof.recipientName}</Text>
              </View>
            )}
            {proof.lat != null && proof.lng != null && (
              <View style={styles.proofMetaRow}>
                <MaterialIcons name="location-on" size={16} color={palette.inkMuted} />
                <Text style={styles.proofMetaText}>
                  {proof.lat.toFixed(5)}, {proof.lng.toFixed(5)}
                </Text>
              </View>
            )}
            {!!proof.notes && (
              <Text style={styles.proofNotes}>“{proof.notes}”</Text>
            )}
            {!proof.photoUrl && (
              <View style={styles.proofMetaRow}>
                <MaterialIcons name="no-photography" size={16} color={palette.inkMuted} />
                <Text style={styles.proofMetaText}>No photo yet</Text>
              </View>
            )}
            <Button
              label="Take delivery photo"
              variant="secondary"
              size="sm"
              icon="camera-outline"
              style={styles.proofButton}
              onPress={() =>
                router.push({
                  pathname: "/capture-proof",
                  params: { id: params.id },
                })
              }
            />
          </Card>
        )}

        {/* Rate the delivery — available once it has been delivered */}
        {apiDelivery.status === "DELIVERED" && (
          <RateDeliverySheet deliveryId={apiDelivery.id} />
        )}

        {/* Footer Actions */}
        <FooterActions onContactSupport={handleContactSupport} />

        {/* Cancel delivery (only while pending/confirmed) */}
        {canCancel && (
          <Button
            label="Cancel delivery"
            variant="secondary"
            danger
            icon="close-circle-outline"
            onPress={handleCancel}
            loading={canceling}
          />
        )}

        {/* Order again — clone a settled delivery into a fresh one */}
        {meta?.terminal && (
          <Button
            label="Order again"
            variant="secondary"
            icon="refresh"
            onPress={handleReorder}
            loading={reordering}
          />
        )}
      </ScreenScroll>
    </View>
  );
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorPage: {
    padding: 16,
    gap: 8,
  },
  errorId: textStyles.small,
  hero: {
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: radius.card,
    backgroundColor: palette.green,
  },
  heroEnded: {
    backgroundColor: palette.inkMuted,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  statusPill: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 28,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: palette.greenGraphic,
  },
  statusPillText: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: palette.greenDark,
  },
  heroId: {
    fontSize: 13,
    lineHeight: 18,
    color: palette.white,
  },
  heroTitle: {
    ...textStyles.title,
    marginTop: 12,
    color: palette.white,
  },
  heroBottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 12,
  },
  heroArrival: {
    flexShrink: 1,
  },
  heroLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: palette.white,
  },
  heroTime: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: palette.white,
  },
  heroButton: {
    marginLeft: "auto",
  },
  exceptionBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  exceptionTitle: {
    ...textStyles.bodyStrong,
    fontWeight: "800",
  },
  exceptionText: {
    ...textStyles.label,
    fontWeight: "400",
    marginTop: 2,
  },
  cardTitle: {
    ...textStyles.h2,
    marginBottom: 14,
  },
  detailsCard: {
    paddingBottom: 6,
  },
  rows: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
  rowValue: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "right",
    color: palette.ink,
  },
  rowSubValue: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "right",
    color: palette.inkMuted,
  },
  paymentValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  proofCard: {
    gap: 8,
  },
  proofPhoto: {
    width: "100%",
    height: 180,
    borderRadius: radius.tile,
    backgroundColor: palette.neutral,
  },
  proofMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  proofMetaText: {
    ...textStyles.small,
    flex: 1,
  },
  proofNotes: {
    ...textStyles.small,
    fontStyle: "italic",
  },
  proofButton: {
    marginTop: 4,
  },
});
