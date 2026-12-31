import { colors, commonStyles, palette, radius, spacing } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  EmptyState,
  InlineError,
  ScreenHeader,
  Text,
  TextField,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePaymentMethods } from "@/features/profile/hooks/usePaymentMethods";
import { paymentApi } from "@/features/profile/services/paymentApi";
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
  other: "Card",
};

function detectNetwork(number: string): CardNetwork {
  const clean = number.replace(/\s/g, "");
  if (/^4/.test(clean)) return "visa";
  if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return "mastercard";
  if (/^3[47]/.test(clean)) return "amex";
  return "other";
}

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function PaymentMethodsScreen() {
  const insets = useSafeAreaInsets();
  const { data: apiMethods, remove, setDefault, refetch } = usePaymentMethods();

  const methods: PaymentMethod[] = apiMethods.map((m) => ({
    id: m.id,
    network: (m.network as CardNetwork) || "other",
    last4: m.last4,
    holderName: m.holderName,
    expiry: m.expiry,
    isDefault: m.isDefault,
  }));

  const [showModal, setShowModal] = useState(false);
  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [formError, setFormError] = useState(false);

  const handleSetDefault = async (id: string) => {
    try {
      await setDefault(id);
    } catch {
      Alert.alert("Error", "Failed to set default card");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Remove Card", "Are you sure you want to remove this card?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await remove(id);
          } catch {
            Alert.alert("Error", "Failed to remove card");
          }
        },
      },
    ]);
  };

  const handleAddCard = async () => {
    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length < 16 || !holderName.trim() || expiry.length < 5 || cvv.length < 3) {
      setFormError(true);
      return;
    }
    setFormError(false);
    try {
      await paymentApi.add({
        network: detectNetwork(digits),
        last4: digits.slice(-4),
        holderName: holderName.trim(),
        expiry,
      });
      setShowModal(false);
      setCardNumber("");
      setHolderName("");
      setExpiry("");
      setCvv("");
      refetch();
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to add card");
    }
  };

  return (
    <View style={s.root}>
      <ScreenHeader title="Payment methods" />

      <ScrollView
        testID="payment-methods-scroll"
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Cards ── */}
        {methods.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon={({ color, size }) => <MaterialIcons name="credit-card" color={color} size={size} />}
              title="No cards added"
              message="Add a card to pay for your deliveries."
            />
          </Animated.View>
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

      {/* ── Add card buttons ── */}
      <BottomBar>
        <View style={s.barActions}>
          {/* Native Stripe PaymentSheet (only when a publishable key is set) */}
          <StripeAddCard onAdded={refetch} />
          <Button
            label="Add card"
            icon="add"
            onPress={() => {
              setFormError(false);
              setShowModal(true);
            }}
          />
        </View>
      </BottomBar>

      {/* ── Add card modal ── */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={commonStyles.scrim}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[commonStyles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
            <View style={commonStyles.sheetHandle} />
            <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
              Add new card
            </Text>

            <View style={s.sheetFields}>
              <TextField
                label="Card number"
                placeholder="1234 5678 9012 3456"
                value={cardNumber}
                onChangeText={(v) => setCardNumber(formatCardNumber(v))}
                keyboardType="number-pad"
                autoCapitalize="none"
              />
              <TextField
                label="Cardholder name"
                placeholder="Name on card"
                value={holderName}
                onChangeText={setHolderName}
                autoCapitalize="none"
              />
              <View style={s.modalRow}>
                <View style={s.modalHalf}>
                  <TextField
                    label="Expiry"
                    placeholder="MM/YY"
                    value={expiry}
                    onChangeText={(v) => setExpiry(formatExpiry(v))}
                    keyboardType="number-pad"
                    autoCapitalize="none"
                  />
                </View>
                <View style={s.modalHalf}>
                  <TextField
                    label="CVV"
                    placeholder="123"
                    value={cvv}
                    onChangeText={(v) => setCvv(v.replace(/\D/g, "").slice(0, 4))}
                    keyboardType="number-pad"
                    secureTextEntry
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>

            {formError && <InlineError style={s.formError} message="Fill in all card details." />}

            <View style={s.modalActions}>
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => setShowModal(false)}
                style={s.actionButton}
              />
              <Button label="Add card" onPress={handleAddCard} style={s.actionButton} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
              <Text style={s.defaultBadgeText}>Default</Text>
            </View>
          )}
        </View>
        <Text style={s.cardNumber} accessibilityLabel={`Card ending in ${method.last4}`}>
          •••• •••• •••• {method.last4}
        </Text>
        <View style={s.cardBottom}>
          <View style={s.cardHolderColumn}>
            <Text style={s.cardMeta}>Cardholder</Text>
            <Text style={s.cardMetaValue} numberOfLines={1}>
              {method.holderName}
            </Text>
          </View>
          <View>
            <Text style={s.cardMeta}>Expires</Text>
            <Text style={s.cardMetaValue}>{method.expiry}</Text>
          </View>
        </View>
      </View>

      <View style={s.cardActions}>
        {!method.isDefault && (
          <Button
            variant="text"
            size="sm"
            label="Set as default"
            color={palette.greenDark}
            onPress={onSetDefault}
            style={s.actionLink}
          />
        )}
        <Button
          variant="text"
          size="sm"
          danger
          label="Remove"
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
  barActions: {
    flex: 1,
    gap: 10,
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
  // Sheet
  sheetFields: {
    gap: 14,
    marginTop: 14,
  },
  modalRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  modalHalf: {
    flex: 1,
  },
  formError: {
    marginTop: 10,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
  },
});
