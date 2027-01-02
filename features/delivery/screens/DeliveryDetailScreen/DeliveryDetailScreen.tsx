import { MaterialIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Chip,
  DetailRow,
  KeyboardSpace,
  LoadProblem,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { localeTag, t } from "@/i18n";
import { colors, commonStyles, palette, radius, textStyles } from "@/styles/common";
import {
  failureReasonMessage,
  statusMeta,
} from "@/services/deliveryStatus";
import { deliveryApi } from "../../services/deliveryApi";
import { useDeliveryTracking } from "../../hooks/useDeliveryTracking";
import { HandoffConfirmCard } from "./components/HandoffConfirmCard";
import { ReceiverCard } from "@/features/delivery/components/ReceiverCard";
import { RateDeliverySheet } from "../../components/RateDeliverySheet";
import { RouteBlock } from "../../components/RouteBlock";
import {
  deliverySteps,
  type Delivery,
} from "./DeliveryDetailScreen.types";
import { NextActions } from "./components/NextActions";
import { StepItem } from "./components/StepItem";
import { deliveryTime, expectedArrival, formatMoment, formatPickup } from "../../utils/deliveryTime";
import { deliveryMoney } from "../../utils/deliveryMoney";
import { formatCurrency } from "@/utils/currency";

// Mirrors the backend: only these statuses can be canceled.
const CANCELABLE_STATUSES = ["SCHEDULED", "PENDING", "CONFIRMED"];

// ==================== MAIN COMPONENT ====================
export function DeliveryDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { data: apiDelivery, loading, error, refetch } = useDeliveryTracking(params.id);
  const [canceling, setCanceling] = useState(false);

  const canCancel =
    !!apiDelivery && CANCELABLE_STATUSES.includes(apiDelivery.status);

  const handleCancel = () => {
    if (!apiDelivery) return;
    Alert.alert(
      t("Cancel delivery?"),
      t("This will cancel the delivery and recall the drone. This cannot be undone."),
      [
        { text: t("Keep delivery"), style: "cancel" },
        {
          text: t("Cancel delivery"),
          style: "destructive",
          onPress: async () => {
            try {
              setCanceling(true);
              await deliveryApi.cancel(apiDelivery.id);
              await refetch();
              Alert.alert(t("Delivery canceled"), t("Your delivery has been canceled."));
            } catch (err) {
              Alert.alert(
                t("Couldn't cancel"),
                err instanceof Error ? err.message : t("Please try again."),
              );
            } finally {
              setCanceling(false);
            }
          },
        },
      ],
    );
  };

  const delivery: Delivery = apiDelivery
    ? {
        id: apiDelivery.trackingId,
        status: statusMeta(apiDelivery.status).label,
        from: apiDelivery.fromAddress,
        to: apiDelivery.toAddress,
        sender: t("You"),
        receiver: apiDelivery.receiver,
        pickupAt: formatPickup(apiDelivery),
        pkg: {
          name: apiDelivery.packages,
          size: apiDelivery.packageSize,
          weight: t("{weight} kg", { weight: apiDelivery.packageWeight }),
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

  const money = apiDelivery ? deliveryMoney(apiDelivery) : null;
  const offTrackNote = [
    canceled
      ? t("This delivery is not going ahead.")
      : failureReasonMessage(apiDelivery?.failureReason),
    money?.note,
  ]
    .filter(Boolean)
    .join(" ");

  const when = apiDelivery ? deliveryTime(apiDelivery) : null;
  const arrival = apiDelivery ? expectedArrival(apiDelivery) : null;

  const proof = apiDelivery?.proofOfDelivery ?? null;

  // Not while it is loaded again: that would also lose the place on the page.
  if (loading && apiDelivery?.id !== params.id) {
    return (
      <View style={commonStyles.container}>
        <ScreenHeader title={t("Delivery detail")} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
        </View>
      </View>
    );
  }

  // Without a delivery to show. One that fails to load again keeps the page, with a line above it.
  if (!apiDelivery || !money) {
    return (
      <View style={commonStyles.container}>
        <ScreenHeader title={t("Delivery detail")} />
        <LoadProblem
          what={t("this delivery")}
          reason={error ?? t("Delivery not found")}
          onRetry={refetch}
          style={styles.problem}
        />
      </View>
    );
  }

  const handleTrackMap = () => {
    router.push({ pathname: "/track-on-map", params: { id: params.id } });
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
    <KeyboardSpace style={commonStyles.container}>
      <ScreenHeader title={t("Delivery detail")} />
      <ScreenScroll
        testID="delivery-detail-scroll"
        contentContainerStyle={commonStyles.screenContent}
      >
        {error ? <LoadProblem what={t("this delivery")} reason={error} isStale onRetry={refetch} /> : null}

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
          {/* One that ended early has no arrival to wait for and no flight to follow. */}
          {ended ? null : (
            <View style={styles.heroBottom}>
              {when ? (
                <View style={styles.heroArrival}>
                  <Text style={styles.heroLabel}>{when.label}</Text>
                  <Text style={styles.heroTime}>{when.time}</Text>
                </View>
              ) : null}
              <Button
                label={t("Track on map")}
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

        {/* Recipient handoff — finalize the delivery with the 6-digit code. First, because the
            drone waits for it. */}
        {apiDelivery.status === "AWAITING_HANDOFF" && (
          <HandoffConfirmCard
            deliveryId={apiDelivery.id}
            toAddress={apiDelivery.toAddress}
            receiver={apiDelivery.receiver}
            hasReceiverPage={!!apiDelivery.shareUrl}
            onConfirmed={refetch}
          />
        )}

        {/* Status. A canceled delivery takes none of the steps still to come. How far a failed one
            got is not known: it can end before the drone left, and had every step ticked. */}
        {canceled || meta?.kind === "failed" ? null : (
          <Card>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              {t("Status")}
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
                  // At AWAITING_HANDOFF the confirm card above is the single primary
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

        {meta?.terminal || offTrack ? null : <ReceiverCard delivery={apiDelivery} />}

        {/* Details */}
        <Card style={styles.detailsCard}>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            {t("Details")}
          </Text>
          <RouteBlock from={delivery.from} to={delivery.to} />
          <View style={styles.rows}>
            <DetailRow first label={t("Sender")} value={delivery.sender} />
            <DetailRow label={t("Receiver")} value={delivery.receiver} />
            {apiDelivery.receiverPhone ? (
              <DetailRow label={t("Receiver's phone")} value={apiDelivery.receiverPhone} />
            ) : null}
            <DetailRow label={t("Pickup date")} value={delivery.pickupAt} />
            {arrival ? (
              <DetailRow label={t("Estimated date")} value={formatMoment(arrival)} />
            ) : null}
            <DetailRow
              label={t("Package")}
              value={
                <>
                  <Text style={styles.rowValue}>{delivery.pkg.name}</Text>
                  <Text style={styles.rowSubValue}>
                    {`${t(delivery.pkg.size)}, ${delivery.pkg.weight}`}
                  </Text>
                </>
              }
            />
            <DetailRow
              label={t("Payment")}
              value={
                <View style={styles.paymentValue}>
                  <Chip label={money.label} tone={money.tone} />
                  <Text style={styles.rowValue}>{formatCurrency(money.price)}</Text>
                </View>
              }
            />
            {money.credits > 0 ? (
              <DetailRow label={t("Paid with credits")} value={formatCurrency(money.credits)} />
            ) : null}
            {money.returned > 0 ? (
              <DetailRow label={t("Back in your wallet")} value={formatCurrency(money.returned)} />
            ) : null}
          </View>
        </Card>

        {/* Proof of Delivery */}
        {proof && (
          <Card style={styles.proofCard}>
            <Text accessibilityRole="header" style={styles.cardTitle}>
              {t("Proof of Delivery")}
            </Text>
            {proof.photoUrl && (
              <Image
                source={{ uri: proof.photoUrl }}
                style={styles.proofPhoto}
                contentFit="cover"
                transition={200}
                accessibilityLabel={t("Delivery photo")}
              />
            )}
            <View style={styles.proofMetaRow}>
              <MaterialIcons name="schedule" size={16} color={palette.inkMuted} />
              <Text style={styles.proofMetaText}>
                {t("Delivered {date}", { date: new Date(proof.capturedAt).toLocaleString(localeTag()) })}
              </Text>
            </View>
            {!!proof.recipientName && (
              <View style={styles.proofMetaRow}>
                <MaterialIcons name="person" size={16} color={palette.inkMuted} />
                <Text style={styles.proofMetaText}>
                  {t("Received by {name}", { name: proof.recipientName ?? "" })}
                </Text>
              </View>
            )}
            {proof.confirmedBy ? (
              <View style={styles.proofMetaRow}>
                <MaterialIcons name="pin" size={16} color={palette.inkMuted} />
                <Text style={styles.proofMetaText}>
                  {proof.confirmedBy === "RECEIVER"
                    ? t("{name} entered the code", { name: proof.recipientName ?? apiDelivery.receiver })
                    : t("You entered the code")}
                </Text>
              </View>
            ) : null}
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
                <Text style={styles.proofMetaText}>{t("No photo yet")}</Text>
              </View>
            )}
            <Button
              label={t("Take delivery photo")}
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

        <NextActions delivery={apiDelivery} isSettled={!!meta?.terminal} />

        {/* Cancel delivery (only while pending/confirmed) */}
        {canCancel && (
          <Button
            label={t("Cancel delivery")}
            variant="secondary"
            danger
            icon="close-circle-outline"
            onPress={handleCancel}
            loading={canceling}
          />
        )}

      </ScreenScroll>
    </KeyboardSpace>
  );
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  problem: {
    paddingTop: 48,
  },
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
