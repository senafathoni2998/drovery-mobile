import { t } from "@/i18n";
import { colors, palette, radius, spacing } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  EmptyState,
  LoadProblem,
  ScreenHeader,
  Text,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { usePaymentMethods } from "@/features/profile/hooks/usePaymentMethods";
import { ENV } from "@/config/env";
import { StripeAddCard } from "./StripeAddCard";

// ── Types ─────────────────────────────────────────────────────────────────────

type CardNetwork = "visa" | "mastercard" | "amex" | "other";

interface PaymentMethod {
  id: string;
  network: CardNetwork;
  last4: string;
  holderName: string;
  expiry: string;
  isDefault: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const NETWORK_COLORS: Record<CardNetwork, string> = {
  visa: palette.greenDark,
  mastercard: palette.ink,
  amex: palette.inkMuted,
  other: palette.inkMuted,
};

const NETWORK_LABEL: Record<CardNetwork, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "Amex",
  get other() { return t("Card"); },
};

/** Whether a card is past its last month. `expiry` is "MM/YY". */
function hasExpired(expiry: string): boolean {
  const [month, year] = expiry.split("/").map(Number);
  // The first moment after that month. Not for something that is no date.
  return new Date(2000 + year, month, 1).getTime() <= Date.now();
}

// ── Component ─────────────────────────────────────────────────────────────────

export function PaymentMethodsScreen() {
  const { data: apiMethods, loading, error, remove, setDefault, refetch } = usePaymentMethods();
  // Cards are entered with Stripe, or not at all: the app itself must never see a card number.
  const canAdd = !!ENV.STRIPE_PUBLISHABLE_KEY;

  const methods: PaymentMethod[] = apiMethods.map((m) => ({
    id: m.id,
    network: (m.network as CardNetwork) || "other",
    last4: m.last4,
    holderName: m.holderName,
    expiry: m.expiry,
    isDefault: m.isDefault,
  }));

  const handleSetDefault = async (id: string) => {
    try {
      await setDefault(id);
    } catch {
      Alert.alert(t("Error"), t("Failed to set default card"));
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(t("Remove Card"), t("Are you sure you want to remove this card?"), [
      { text: t("Cancel"), style: "cancel" },
      {
        text: t("Remove"),
        style: "destructive",
        onPress: async () => {
          try {
            await remove(id);
          } catch {
            Alert.alert(t("Error"), t("Failed to remove card"));
          }
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <ScreenHeader title={t("Payment methods")} />

      <ScrollView
        testID="payment-methods-scroll"
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Cards ── */}
        {error ? (
          <LoadProblem
            what={t("your cards")}
            reason={error}
            isStale={methods.length > 0}
            onRetry={refetch}
          />
        ) : null}
        {methods.length === 0 ? (
          loading ? (
            <ActivityIndicator
              size="large"
              color={colors.primary.DEFAULT}
              accessibilityLabel={t("Loading cards")}
              style={s.spinner}
            />
          ) : error ? null : (
            <Animated.View entering={FadeInDown.duration(400)}>
              <EmptyState
                icon={({ color, size }) => <MaterialIcons name="credit-card" color={color} size={size} />}
                title={t("No cards added")}
                message={
                  canAdd
                    ? t("Add a card to pay for your deliveries.")
                    : t("Paying by card is not switched on yet. You can place orders without a card.")
                }
              />
            </Animated.View>
          )
        ) : (
          methods.map((method, index) => (
            <Animated.View
              key={method.id}
              entering={FadeInRight.delay(index * 80).duration(400)}
            >
              <CardTile
                method={method}
                onSetDefault={() => handleSetDefault(method.id)}
                onDelete={() => handleDelete(method.id)}
              />
            </Animated.View>
          ))
        )}
      </ScrollView>

      {canAdd ? (
        <BottomBar>
          <StripeAddCard onAdded={refetch} />
        </BottomBar>
      ) : null}
    </View>
  );
}

// ── CardTile ──────────────────────────────────────────────────────────────────

function CardTile({
  method,
  onSetDefault,
  onDelete,
}: {
  method: PaymentMethod;
  onSetDefault: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={s.cardWrapper}>
      <View style={[s.card, { backgroundColor: NETWORK_COLORS[method.network] }]}>
        <View pointerEvents="none" style={s.circleTop} />
        <View pointerEvents="none" style={s.circleBottom} />
        <View style={s.cardTop}>
          <Text style={s.cardNetwork}>{NETWORK_LABEL[method.network]}</Text>
          {method.isDefault && (
            <View style={s.defaultBadge}>
              <Text style={s.defaultBadgeText}>{t("Default")}</Text>
            </View>
          )}
        </View>
        <Text style={s.cardNumber} accessibilityLabel={t("Card ending in {digits}", { digits: method.last4 })}>
          •••• •••• •••• {method.last4}
        </Text>
        <View style={s.cardBottom}>
          <View style={s.cardHolderColumn}>
            <Text style={s.cardMeta}>{t("Cardholder")}</Text>
            <Text style={s.cardMetaValue} numberOfLines={1}>
              {method.holderName}
            </Text>
          </View>
          <View>
            <Text style={s.cardMeta}>{t("Expires")}</Text>
            <Text style={s.cardMetaValue}>
              {hasExpired(method.expiry) ? t("{date}, expired", { date: method.expiry }) : method.expiry}
            </Text>
          </View>
        </View>
      </View>

      <View style={s.cardActions}>
        {!method.isDefault && (
          <Button
            variant="text"
            size="sm"
            label={t("Set as default")}
            color={palette.greenDark}
            onPress={onSetDefault}
            style={s.actionLink}
          />
        )}
        <Button
          variant="text"
          size="sm"
          danger
          label={t("Remove")}
          icon="trash-outline"
          onPress={onDelete}
          style={[s.actionLink, s.removeLink]}
        />
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.lg,
  },
  spinner: {
    marginTop: 60,
  },
  // Card
  cardWrapper: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  card: {
    minHeight: 172,
    justifyContent: "space-between",
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: radius.card,
    overflow: "hidden",
  },
  circleTop: {
    position: "absolute",
    right: -40,
    top: -56,
    width: 170,
    height: 170,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    opacity: 0.09,
  },
  circleBottom: {
    position: "absolute",
    right: 60,
    bottom: -84,
    width: 150,
    height: 150,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    opacity: 0.07,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  cardNetwork: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "800",
    color: colors.white,
  },
  defaultBadge: {
    minHeight: 24,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  defaultBadgeText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: palette.greenDark,
  },
  cardNumber: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    letterSpacing: 1.6,
    color: colors.white,
  },
  cardBottom: {
    flexDirection: "row",
    gap: 36,
  },
  cardHolderColumn: {
    flexShrink: 1,
    minWidth: 0,
  },
  cardMeta: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.text.onPrimaryMuted,
  },
  cardMetaValue: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.white,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
    paddingTop: 2,
  },
  actionLink: {
    minWidth: 44,
  },
  removeLink: {
    marginLeft: "auto",
  },
});
