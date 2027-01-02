import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AuthHero, ScreenScroll, Button, Notice, Text, TextField } from "@/components/ui";
import { t } from "@/i18n";
import { colors } from "@/styles/common";
import { useAuth } from "@/contexts/AuthContext";
import { verificationApi } from "@/features/auth/services/verificationApi";
import { authStyles } from "../LoginScreen/LoginScreen.styles";

type Status = "idle" | "verifying" | "verified" | "error";

export function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();
  const { refreshUser, isAuthenticated } = useAuth();

  const [token, setToken] = useState(params.token ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  const verify = async (value: string) => {
    if (!value.trim()) {
      setError(t("Verification code is required"));
      return;
    }
    setStatus("verifying");
    setError(null);
    setResent(false);
    try {
      await verificationApi.verifyEmail(value.trim());
      await refreshUser();
      setStatus("verified");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error
          ? err.message
          : t("Invalid or expired code. Request a new one."),
      );
    }
  };

  // Auto-verify when arriving via the email deep link.
  useEffect(() => {
    if (params.token) {
      verify(params.token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setResent(false);
    try {
      await verificationApi.resendVerification();
      setResent(true);
    } catch {
      setError(t("Couldn't resend right now. Try again later."));
    } finally {
      setResending(false);
    }
  };

  const verified = status === "verified";

  return (
    <ScreenScroll testID="auth-scroll" style={authStyles.page} bottom={20}>
      <AuthHero
        payload="mail"
        badge={verified}
        onBack={() => router.replace(isAuthenticated ? "/(tabs)" : "/login")}
        backLabel={isAuthenticated ? t("Back to home") : t("Back to login")}
      />

      <View style={authStyles.body}>
        <Text accessibilityRole="header" style={authStyles.heading}>
          {verified ? t("Email verified") : t("Verify your email")}
        </Text>
        <Text style={authStyles.subline}>
          {verified
            ? t("Thanks! Your email is now confirmed.")
            : t("Enter the code from your email, or tap the link we sent.")}
        </Text>

        {status === "verifying" ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary.DEFAULT} />
            <Text style={styles.metaText}>{t("Verifying…")}</Text>
          </View>
        ) : verified ? (
          <Button
            label={t("Continue")}
            onPress={() => router.replace("/(tabs)")}
            style={styles.continue}
          />
        ) : (
          <>
            <View style={styles.field}>
              <TextField
                label={t("Verification code")}
                placeholder={t("Paste the code from your email")}
                value={token}
                error={error}
                onChangeText={(v) => {
                  setToken(v);
                  setError(null);
                  setResent(false);
                }}
                autoCapitalize="none"
              />
            </View>

            {resent && !error ? (
              <Notice style={styles.resent}>{t("We've sent a new verification email.")}</Notice>
            ) : null}

            <Button label={t("Verify email")} onPress={() => verify(token)} style={authStyles.action} />

            {isAuthenticated && (
              <Button
                variant="text"
                size="sm"
                label={resending ? t("Sending…") : t("Resend verification email")}
                accessibilityLabel={t("Resend verification email")}
                onPress={handleResend}
                disabled={resending}
                style={authStyles.textAction}
              />
            )}
          </>
        )}
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: 20 },
  center: { alignItems: "center", gap: 8, paddingVertical: 24 },
  metaText: { fontSize: 14, lineHeight: 20, color: colors.text.muted },
  resent: { marginTop: 12 },
  continue: { marginTop: 24 },
});
