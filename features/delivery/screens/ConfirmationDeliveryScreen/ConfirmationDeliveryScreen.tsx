import { t } from "@/i18n";
import { floatingShadow, palette, radius, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import {
  AppMap,
  BottomBar,
  Button,
  Card,
  DetailRow,
  EmptyState,
  HeaderIconButton,
  KeyboardSpace,
  Notice,
  ScreenHeader,
  Text,
  Toggle,
  useFieldInView,
} from "@/components/ui";
import { Marker, Polyline, type default as MapView } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { deliveryApi } from "../../services/deliveryApi";
import { RouteBlock } from "@/features/delivery/components/RouteBlock";
import { PACKAGE_TYPES } from "@/features/delivery/packageTypes";
import { PromoCodeInput } from "@/features/promo/components/PromoCodeInput";
import type { PromoPreview } from "@/features/promo/services/promoApi";
import { useCreditBalance } from "@/features/wallet/hooks/useCreditBalance";
import { draftParams, isComplete, readDraft } from "@/features/delivery/utils/draft";
import { jakartaTime } from "@/features/delivery/utils/jakartaTime";
import { formatWireDate, formatWireTime } from "@/features/delivery/utils/pickupDateTime";
import { orderOnce, orderProblem } from "@/features/delivery/utils/orderOnce";
import { orderPlaced } from "@/features/delivery/utils/orderPlaced";
import { SERVICE_REGION } from "@/features/delivery/utils/serviceRegion";
import { parseWeight } from "@/features/delivery/utils/weight";
import { formatCurrency } from "@/utils/currency";
import { useKeyboardOpen } from "@/hooks/useKeyboardOpen";
import { useQuote } from "./useQuote";

const cents = (amount: number) => Math.round(amount * 100) / 100;

/**
 * The last look at an order: where, what, when and how much. Every order goes through here, a new
 * one as well as one that is ordered again, so nobody pays a price that they have not seen.
 */
export function ConfirmationDeliveryScreen() {
  const scroll = useRef<ScrollView>(null);
  const field = useFieldInView(scroll);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const mapReady = useRef(false);
  // Only its bar stays while a promo code is typed: the field would hardly fit under the map.
  const mapHeight = insets.top + (useKeyboardOpen() ? 76 : 236);

  const draft = readDraft(useLocalSearchParams());
  const { quote, route, retry } = useQuote(draft);
  // An applied promo preview (advisory); the backend re-validates at create().
  const [promo, setPromo] = useState<PromoPreview | null>(null);
  const balance = useCreditBalance();
  const [useCredits, setUseCredits] = useState(true);
  const [ordering, setOrdering] = useState(false);

  // The same sums as the server makes: first the promo code, and credits for what is left.
  const price = "total" in quote ? quote.total : null;
  const discount = promo?.valid && price != null ? cents(price - (promo.finalTotal ?? price)) : 0;
  const credits = price != null && useCredits ? cents(Math.min(balance, price - discount)) : 0;
  const total = price != null ? cents(price - discount - credits) : null;

  // What a code takes off depends on the price, so with another price it has to be tried again.
  useEffect(() => setPromo(null), [price]);

  const fitMap = useCallback(() => {
    if (!mapReady.current || !route) return;
    mapRef.current?.fitToCoordinates([route.from, route.to], {
      edgePadding: { top: insets.top + 16, right: 60, bottom: 60, left: 60 },
      animated: true,
    });
  }, [route, insets.top]);
  useEffect(fitMap, [fitMap]);

  const edit = () =>
    router.dismissTo({ pathname: "/create-delivery", params: draftParams(draft) });

  if (!isComplete(draft)) {
    return (
      <View style={s.root}>
        <ScreenHeader title={t("Confirmation")} />
        <EmptyState
          icon="document-text-outline"
          title={t("This order is not complete")}
          message={t("Fill in what is missing to see the price.")}
          actionLabel={t("Fill it in")}
          onAction={edit}
        />
      </View>
    );
  }

  const order = async () => {
    if (ordering || quote.state !== "ready") return;
    setOrdering(true);
    try {
      const { date, time } = draft.pickupDate
        ? { date: draft.pickupDate, time: draft.pickupTime }
        : jakartaTime();
      const delivery = await orderOnce(JSON.stringify(draft), (key) =>
        deliveryApi.create(
          {
            fromAddress: draft.from,
            toAddress: draft.to,
            receiver: draft.receiver,
            receiverPhone: draft.receiverPhone || undefined,
            packages: draft.packages,
            packageSize: draft.packageSize,
            packageWeight: parseWeight(draft.packageWeight) ?? 0,
            packageTypes: draft.packageTypes,
            pickupDate: date,
            pickupTime: time,
            fromLat: route?.from.latitude,
            fromLng: route?.from.longitude,
            toLat: route?.to.latitude,
            toLng: route?.to.longitude,
            // Only send a code the preview accepted; the backend re-validates + applies it.
            promoCode: promo?.valid && promo.code ? promo.code : undefined,
            useCredits: credits > 0 || undefined,
          },
          key,
        ),
      );
      // In the place of this screen, so that going back does not lead to a button that orders.
      router.replace(orderPlaced(delivery));
      // It can be the order of an earlier try, which went through with other choices.
      if (total != null && cents(delivery.estimatedPrice) !== total) {
        Alert.alert(
          t("Your order is placed"),
          t("It costs {price}, and not {total} as the last page said.", { price: formatCurrency(delivery.estimatedPrice), total: formatCurrency(total) }),
        );
      }
    } catch (error) {
      Alert.alert(...orderProblem(error));
      setOrdering(false);
    }
  };

  const packageSummary = [
    t(draft.packageSize),
    t("{weight} kg", { weight: parseWeight(draft.packageWeight) ?? draft.packageWeight }),
    ...draft.packageTypes.map((id) => PACKAGE_TYPES.find((type) => type.id === id)?.label ?? id),
  ].join(", ");

  return (
    <KeyboardSpace style={s.root}>
      {/* ── MAP — explicit height so fitToCoordinates works reliably ── */}
      <View style={[s.mapContainer, { height: mapHeight }]}>
        <AppMap
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={SERVICE_REGION}
          onMapReady={() => {
            mapReady.current = true;
            fitMap();
          }}
        >
          {route && (
            <>
              <Marker coordinate={route.from} title={t("Pickup")}>
                <View style={s.markerFrom} />
              </Marker>
              <Marker coordinate={route.to} title={t("Destination")}>
                <MaterialIcons name="location-on" size={38} color={palette.orange} />
              </Marker>
              <Polyline
                coordinates={[route.from, route.to]}
                strokeColor={palette.greenGraphic}
                strokeWidth={4}
                lineDashPattern={[1, 10]}
              />
            </>
          )}
        </AppMap>

        {/* Back button and title, floating over the map */}
        <View style={[s.mapBar, { top: insets.top + 16 }]}>
          <View style={s.backBtn}>
            <HeaderIconButton
              icon="arrow-back"
              label={t("Go back")}
              color={palette.ink}
              onPress={() => router.back()}
            />
          </View>
          <View style={s.titlePill}>
            <Text accessibilityRole="header" numberOfLines={1} style={s.titleText}>
              {t("Confirmation")}
            </Text>
          </View>
        </View>
      </View>

      {/* ── CARDS ── */}
      <ScrollView
        ref={scroll}
        {...field}
        style={s.scroll}
        contentContainerStyle={s.cards}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={s.detailsCard}>
          <View style={s.cardHeader}>
            <Text accessibilityRole="header" style={textStyles.h2}>
              {t("Details")}
            </Text>
            <Button label={t("Edit")} variant="text" size="sm" flush icon="create-outline" onPress={edit} />
          </View>

          <RouteBlock from={draft.from} to={draft.to} />
          {"reason" in quote ? (
            <View style={s.problem}>
              <Notice
                tone={quote.state === "waiting" ? "warning" : "error"}
                icon={quote.state === "waiting" ? "cloud-outline" : "alert-circle-outline"}
              >
                {quote.reason}
              </Notice>
              {quote.state === "refused" ? (
                <Button label={t("Choose another address")} variant="secondary" size="md" onPress={edit} />
              ) : (
                <Button label={t("Try again")} variant="secondary" size="md" icon="refresh" onPress={retry} />
              )}
            </View>
          ) : null}

          <View style={s.rows}>
            <DetailRow label={t("Sender")} value={t("You")} />
            <DetailRow label={t("Receiver")} value={draft.receiver} />
            {draft.receiverPhone ? (
              <DetailRow label={t("Receiver's phone")} value={draft.receiverPhone} />
            ) : null}
            <DetailRow
              label={t("Pickup")}
              value={
                draft.pickupDate
                  ? `${formatWireDate(draft.pickupDate)}, ${formatWireTime(draft.pickupTime)}`
                  : t("As soon as possible")
              }
            />
            <DetailRow
              label={t("Packages")}
              value={
                <>
                  <Text style={s.packagesName}>{draft.packages}</Text>
                  <Text style={s.packagesSub}>{packageSummary}</Text>
                </>
              }
            />
          </View>
        </Card>

        {/* Promo code — previews a discount; the backend re-validates + applies at create() */}
        <Card>
          <Text accessibilityRole="header" style={textStyles.h2}>
            {t("Promo code")}
          </Text>
          <View style={s.promo}>
            <PromoCodeInput
              key={price}
              orderTotal={price}
              onApplied={setPromo}
              onCleared={() => setPromo(null)}
            />
          </View>
        </Card>

        {price != null && (discount > 0 || balance > 0) ? (
          <Card style={s.detailsCard}>
            <Text accessibilityRole="header" style={textStyles.h2}>
              {t("Price")}
            </Text>
            <View style={s.prices}>
              <DetailRow first label={t("Delivery")} value={formatCurrency(price)} />
              {discount > 0 ? (
                <DetailRow label={t("Promo code")} value={`−${formatCurrency(discount)}`} />
              ) : null}
              {balance > 0 ? (
                <View style={s.credits}>
                  <View style={s.creditsText}>
                    <Text style={textStyles.bodyStrong}>{t("Use my credits")}</Text>
                    <Text style={textStyles.small}>
                      {credits > 0
                        ? t("−{used} of the {balance} you have", { used: formatCurrency(credits), balance: formatCurrency(balance) })
                        : t("You have {balance}", { balance: formatCurrency(balance) })}
                    </Text>
                  </View>
                  <Toggle
                    accessibilityLabel={t("Use my credits")}
                    value={useCredits}
                    onValueChange={setUseCredits}
                  />
                </View>
              ) : null}
            </View>
          </Card>
        ) : null}
      </ScrollView>

      {/* ── BOTTOM BAR ── */}
      <BottomBar>
        <View style={s.priceBlock}>
          <Text style={textStyles.small}>
            {quote.state === "loading"
              ? t("Getting price…")
              : quote.state === "refused"
                ? t("Not available")
                : quote.state === "failed"
                  ? t("Price unavailable")
                  : t("Total")}
          </Text>
          <Text style={s.priceValue}>{total == null ? "—" : formatCurrency(total)}</Text>
        </View>

        <Button
          label={draft.pickupDate ? t("Schedule delivery") : t("Deliver now")}
          icon="paper-plane-outline"
          style={s.confirmBtn}
          loading={ordering}
          disabled={quote.state !== "ready"}
          onPress={order}
        />
      </BottomBar>
    </KeyboardSpace>
  );
}

// ==================== STYLES ====================

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.ground,
  },
  mapContainer: {
    width: "100%",
    overflow: "hidden",
  },
  mapBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
    ...floatingShadow,
  },
  titlePill: {
    flexShrink: 1,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
    justifyContent: "center",
    ...floatingShadow,
  },
  titleText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: palette.ink,
  },
  markerFrom: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 5,
    borderColor: palette.greenGraphic,
    backgroundColor: palette.white,
  },
  // Cards
  scroll: {
    flex: 1,
  },
  cards: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  detailsCard: {
    paddingBottom: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  problem: {
    gap: 10,
    marginTop: 14,
  },
  rows: {
    marginTop: 14,
  },
  packagesName: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "right",
    color: palette.ink,
  },
  packagesSub: {
    ...textStyles.small,
    fontWeight: "500",
    textAlign: "right",
  },
  promo: {
    marginTop: 12,
  },
  prices: {
    marginTop: 4,
  },
  credits: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  creditsText: {
    flex: 1,
    minWidth: 0,
  },
  // Bottom bar
  priceBlock: {
    minWidth: 84,
  },
  priceValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: palette.ink,
  },
  confirmBtn: {
    flex: 1,
  },
});
