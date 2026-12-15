import { MaterialIcons } from "@expo/vector-icons";
import { StripeProvider, useStripe } from "@stripe/stripe-react-native";
import React, { useState } from "react";
import { Alert } from "react-native";
import { Button } from "@/components/ui";
import { ENV } from "@/config/env";
import { paymentApi } from "@/features/profile/services/paymentApi";

function CardSetupButton({ onAdded }: { onAdded: () => void }) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  const handleAddCard = async () => {
    setLoading(true);
    try {
      const session = await paymentApi.setupIntent();
      if (session.mock || !session.setupIntentClientSecret) {
        Alert.alert(
          "Stripe not configured",
          "The backend has no Stripe key set, so card entry runs in mock mode. Use the manual form for now.",
        );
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
          Alert.alert("Card not added", result.error.message);
        }
        return;
      }

      await paymentApi.sync();
      onAdded();
      Alert.alert("Card added", "Your card was saved securely with Stripe.");
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Could not add the card.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      label="Add card with Stripe"
      variant="secondary"
      icon={({ color, size }) => <MaterialIcons name="lock" size={size} color={color} />}
      onPress={handleAddCard}
      loading={loading}
    />
  );
}

/**
 * Renders the native Stripe card-entry button — only when a publishable key is
 * configured (`EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`). Otherwise renders nothing
 * and the screen's manual card form is used.
 */
export function StripeAddCard({ onAdded }: { onAdded: () => void }) {
  if (!ENV.STRIPE_PUBLISHABLE_KEY) return null;
  return (
    <StripeProvider publishableKey={ENV.STRIPE_PUBLISHABLE_KEY}>
      <CardSetupButton onAdded={onAdded} />
    </StripeProvider>
  );
}
