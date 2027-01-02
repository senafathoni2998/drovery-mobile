import { t } from "@/i18n";
import { palette, radius, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { BounceIn, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Animated,
  Button,
  Card,
  InfoCell,
  Notice,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { RouteBlock } from "@/features/delivery/components/RouteBlock";
import { ReceiverCard } from "@/features/delivery/components/ReceiverCard";
import { deliveryApi } from "@/features/delivery/services/deliveryApi";
import { formatWireDate, formatWireTime } from "@/features/delivery/utils/pickupDateTime";
import { useLoaded } from "@/hooks/useLoaded";
import { formatCurrency } from "@/utils/currency";

export function CongratulatoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const params = useLocalSearchParams<{
    deliveryId: string;
    orderId: string;
    from: string;
    to: string;
    receiver: string;
    pickupDate: string;
    pickupTime: string;
    price: string;
    handoffCode: string;
  }>();

  // From the server, and not from the params: those can come from any link, and this is what the
  // customer passes on to somebody else. Without an answer it is still in the delivery itself.
  const { deliveryId } = params;
  const { data: delivery } = useLoaded(() => deliveryApi.getById(deliveryId), deliveryId);

  const handleTrackDelivery = () => {
    router.dismissAll();
    setTimeout(() => router.push({ pathname: "/delivery-detail", params: { id: params.deliveryId } }), 50);
  };

  // Not dismissAll(): an order can start in any tab, and that one would be shown.
  const handleBackToHome = useCallback(() => {
    router.dismissTo("/(tabs)");
  }, [router]);

  // Going back means Home here. Before this screen is the form of the order that was just placed.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        handleBackToHome();
        return true;
      });
      return () => back.remove();
    }, [handleBackToHome]),
  );

  return (
    <ScreenScroll
      testID="congratulations-scroll"
      style={s.root}
      bottom={20}
    >
      <Stack.Screen options={{ gestureEnabled: false }} />
      {/* ── HERO ── */}
      <View style={[s.hero, { paddingTop: insets.top + 28 }]}>
        <View style={s.circleTopRight} />
        <View style={s.circleBottomLeft} />

        <Animated.View
          entering={BounceIn.delay(200).duration(700)}
          style={s.iconCircle}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Ionicons name="checkmark" size={48} color={palette.green} />
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400).duration(500)} style={s.heroText}>
          <Text accessibilityRole="header" style={s.heading}>
            {t("Congratulations!")}
          </Text>
          <Text style={s.subheading}>
            {t("Your delivery has been confirmed and is now being processed.")}
          </Text>
        </Animated.View>

        <View style={s.orderPill}>
          <Ionicons name="pricetag-outline" size={16} color={palette.greenDark} />
          <Text style={s.orderPillText}>{`ID ${params.orderId ?? "DRV-00000"}`}</Text>
        </View>
      </View>

      <View style={s.cards}>
        {/* Handoff code — the drone asks for it at drop-off */}
        {params.handoffCode ? (
          <Card>
            <Text accessibilityRole="header" style={textStyles.h2}>
              {t("Handoff code")}
            </Text>
            <View style={s.codeTile}>
              <Text selectable style={s.code}>
                {params.handoffCode}
              </Text>
            </View>
            <Text style={s.codeHint}>{t("Long-press the code to copy.")}</Text>
            <Notice tone="neutral" icon="information-circle-outline" style={s.note}>
              {t("Share this with {receiver}. The drone asks for it at drop-off to release your package. Once it has arrived, you can also look it up in the delivery.", { receiver: params.receiver || t("your recipient") })}
            </Notice>
          </Card>
        ) : null}

        {delivery ? <ReceiverCard delivery={delivery} /> : null}

        {/* Delivery summary */}
        <Card>
          <Text accessibilityRole="header" style={s.summaryTitle}>
            {t("Delivery summary")}
          </Text>
          <RouteBlock from={params.from ?? "—"} to={params.to ?? "—"} />

          <View style={s.cells}>
            <InfoCell
              style={s.cell}
              label={t("Pickup date")}
              value={params.pickupDate ? formatWireDate(params.pickupDate) : "—"}
            />
            <InfoCell
              style={s.cell}
              label={t("Pickup time")}
              value={params.pickupTime ? formatWireTime(params.pickupTime) : "—"}
            />
          </View>

          <View style={s.totalRow}>
            <Text style={textStyles.label}>{t("Total price")}</Text>
            <Text style={s.totalValue}>{formatCurrency(Number(params.price))}</Text>
          </View>
        </Card>

        <View style={s.actions}>
          <Button label={t("Track delivery")} icon="navigate-outline" onPress={handleTrackDelivery} />
          <Button
            label={t("Back to home")}
            variant="secondary"
            icon="home-outline"
            onPress={handleBackToHome}
          />
        </View>
      </View>
    </ScreenScroll>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.ground,
  },
  // Hero
  hero: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: palette.green,
    overflow: "hidden",
  },
  circleTopRight: {
    position: "absolute",
    top: -70,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: palette.greenDark,
  },
  circleBottomLeft: {
    position: "absolute",
    bottom: -80,
    left: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: palette.greenDark,
  },
  iconCircle: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 10,
    borderColor: palette.greenGraphic,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
  },
  heroText: {
    alignItems: "center",
  },
  heading: {
    marginTop: 18,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.28,
    color: palette.white,
  },
  subheading: {
    marginTop: 6,
    maxWidth: 290,
    ...textStyles.body,
    textAlign: "center",
    color: palette.white,
  },
  orderPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    marginTop: 16,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
  },
  orderPillText: {
    ...textStyles.label,
    fontWeight: "700",
    color: palette.greenDark,
  },
  // Cards
  cards: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  codeTile: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: palette.hairline,
    borderRadius: radius.input,
    backgroundColor: palette.ground,
  },
  code: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    letterSpacing: 8,
    textAlign: "center",
    color: palette.ink,
  },
  codeHint: {
    ...textStyles.small,
    marginTop: 8,
    textAlign: "center",
  },
  note: {
    marginTop: 12,
  },
  summaryTitle: {
    ...textStyles.h2,
    marginBottom: 14,
  },
  cells: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  cell: {
    flex: 1,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 10,
    padding: 12,
    borderRadius: radius.note,
    backgroundColor: palette.mint,
  },
  totalValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: palette.greenDark,
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
});
