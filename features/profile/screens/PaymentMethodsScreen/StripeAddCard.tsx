import { MaterialIcons } from "@expo/vector-icons";
import { StripeProvider, useStripe } from "@stripe/stripe-react-native";
import React, { useState } from "react";
import { Alert } from "react-native";
import { Button } from "@/components/ui";
import { ENV } from "@/config/env";
import { paymentApi } from "@/features/profile/services/paymentApi";
import { t } from "@/i18n";

function CardSetupButton({ onAdded }: { onAdded: () => void }) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  const handleAddCard = async () => {
    setLoading(true);
    try {
      const session = await paymentApi.setupIntent();
      if (session.mock || !session.setupIntentClientSecret) {
        Alert.alert(t("Not available yet"), t("Cards can't be added right now. You can place orders without one."));
        return;
      }

      const init = await initPaymentSheet({
        merchantDisplayName: "Drovery",
        customerId: session.customerId,
        customerEphemeralKeySecret: session.ephemeralKeySecret ?? undefined,
        setupIntentClientSecret: session.setupIntentClientSecret,
        allowsDelayedPaymentMethods: false,
      });
      if (init.error) throw new Error(init.error.message);

      const result = await presentPaymentSheet();
      if (result.error) {
        if (result.error.code !== "Canceled") {
          Alert.alert(t("Card not added"), result.error.message);
        }
        return;
      }

      await paymentApi.sync();
      onAdded();
      Alert.alert(t("Card added"), t("Your card was saved securely with Stripe."));
    } catch (err: any) {
      Alert.alert(t("Error"), err?.message ?? t("Could not add the card."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      label={t("Add card")}
      style={{ flex: 1 }}
      icon={({ color, size }) => <MaterialIcons name="lock" size={size} color={color} />}
      onPress={handleAddCard}
      loading={loading}
    />
  );
}

/**
 * Card entry in the sheet of Stripe, which keeps the number away from this app. Needs
 * `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
 */
export function StripeAddCard({ onAdded }: { onAdded: () => void }) {
  return (
    <StripeProvider publishableKey={ENV.STRIPE_PUBLISHABLE_KEY}>
      <CardSetupButton onAdded={onAdded} />
    </StripeProvider>
  );
}
