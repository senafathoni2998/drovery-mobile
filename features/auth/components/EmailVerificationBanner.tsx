import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Notice, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, spacing, textStyles } from "@/styles/common";
import { useAuth } from "@/contexts/AuthContext";
import { verificationApi } from "@/features/auth/services/verificationApi";

/**
 * Dismissable-style prompt shown while the signed-in user's email is unverified.
 * Renders nothing once verified (or when signed out).
 */
export function EmailVerificationBanner() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);

  if (!isAuthenticated || !user || user.emailVerified) return null;

  const handleResend = async () => {
    setResending(true);
    try {
      await verificationApi.resendVerification();
      setResent(true);
    } catch {
      // best-effort
    } finally {
      setResending(false);
    }
  };

  return (
    <Notice
      tone="warning"
      icon={({ color, size }) => <MaterialIcons name="mark-email-unread" size={size} color={color} />}
      style={styles.banner}
    >
      <Text style={styles.title}>{t("Verify your email")}</Text>
      <Text style={styles.subtitle}>
        {resent
          ? t("Verification email sent — check your inbox.")
          : t("Confirm {email} to secure your account.", { email: user.email })}
      </Text>
      <View style={styles.actions}>
        <Button
          variant="text"
          size="sm"
          flush
          color={colors.warning}
          label={t("Verify now")}
          onPress={() => router.push("/verify-email")}
        />
        {!resent && (
          <Button
            variant="text"
            size="sm"
            flush
            color={colors.warning}
            label={resending ? t("Sending…") : t("Resend email")}
            accessibilityLabel={t("Resend email")}
            onPress={handleResend}
            disabled={resending}
          />
        )}
      </View>
    </Notice>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: {
    ...textStyles.label,
    fontWeight: "700",
    color: colors.warning,
  },
  subtitle: {
    ...textStyles.small,
    color: colors.warning,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.lg,
    marginTop: 2,
  },
});
