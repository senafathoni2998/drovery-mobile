import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { AuthHero, Button, KeyboardSpace, ScreenScroll, Text, TextField } from "@/components/ui";
import { passwordApi } from "@/features/auth/services/passwordApi";
import { reasonOf } from "@/hooks/useLoaded";
import { authStyles } from "../LoginScreen/LoginScreen.styles";
import { t } from "@/i18n";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    const trimmed = email.trim();
    if (!trimmed) return setError(t("Email is required"));
    if (!EMAIL_RE.test(trimmed)) return setError(t("Enter a valid email"));

    setError(null);
    setLoading(true);
    try {
      await passwordApi.forgotPassword(trimmed);
      setSent(true);
    } catch (reason) {
      // The server never says whether an account exists: it answers the same for both. So a
      // failure is one, and waiting for an email that was not sent helps nobody.
      setError(reasonOf(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardSpace style={authStyles.page}>
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero payload="lock" onBack={() => router.replace("/login")} backLabel={t("Back to login")} />

        <View style={authStyles.body}>
          {sent ? (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                {t("Check your email")}
              </Text>
              <Text style={authStyles.subline}>
                {t("If an account exists for {email}, we've sent a reset link. Open it on this device, or enter the reset code manually.", { email: email.trim() })}
              </Text>
              <Button
                label={t("Enter reset code")}
                onPress={() => router.replace("/reset-password")}
                style={styles.sentAction}
              />
              <Button
                variant="text"
                size="sm"
                label={t("Back to login")}
                onPress={() => router.replace("/login")}
                style={authStyles.textAction}
              />
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                {t("Forgot password?")}
              </Text>
              <Text style={authStyles.subline}>
                {t("Enter your email and we'll send you a reset link.")}
              </Text>
              <View style={styles.field}>
                <TextField
                  label={t("Email")}
                  placeholder="you@example.com"
                  value={email}
                  error={error}
                  onChangeText={(v) => {
                    setEmail(v);
                    setError(null);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!loading}
                />
              </View>
              <Button
                label={t("Send reset link")}
                onPress={handleSubmit}
                loading={loading}
                style={authStyles.action}
              />
            </>
          )}
        </View>
      </ScreenScroll>
    </KeyboardSpace>
  );
}

const styles = StyleSheet.create({
  field: { marginTop: 20 },
  sentAction: { marginTop: 24 },
});
