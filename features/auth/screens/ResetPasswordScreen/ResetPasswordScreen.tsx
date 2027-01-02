import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  announce,
  AuthHero,
  Button,
  KeyboardSpace,
  Notice,
  PasswordField,
  ScreenScroll,
  Text,
  TextField,
} from "@/components/ui";
import { passwordApi } from "@/features/auth/services/passwordApi";
import { authStyles } from "../LoginScreen/LoginScreen.styles";
import { t } from "@/i18n";

export function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string }>();

  const [token, setToken] = useState(params.token ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // The swap to the done view is silent for screen readers; say it out loud.
  useEffect(() => {
    if (done) {
      announce(t("Password updated. You can now log in with your new password."));
    }
  }, [done]);

  const handleSubmit = async () => {
    if (!token.trim()) return setError(t("Reset code is required"));
    if (password.length < 6) return setError(t("Password must be at least 6 characters"));
    if (password !== confirm) return setError(t("Passwords don't match"));

    setError(null);
    setLoading(true);
    try {
      await passwordApi.resetPassword(token.trim(), password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Invalid or expired reset code. Request a new link."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardSpace style={authStyles.page}>
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero payload="key" onBack={() => router.replace("/login")} backLabel={t("Back to login")} />

        <View style={authStyles.body}>
          {done ? (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                {t("Password updated")}
              </Text>
              <Text style={authStyles.subline}>{t("You can now log in with your new password.")}</Text>
              <Button
                label={t("Go to login")}
                onPress={() => router.replace("/login")}
                style={styles.doneAction}
              />
            </>
          ) : (
            <>
            <Text accessibilityRole="header" style={authStyles.heading}>
              {t("Set a new password")}
            </Text>
            <Text style={authStyles.subline}>
              {t("Enter the reset code from your email and choose a new password.")}
            </Text>

            <View style={styles.fields}>
              <TextField
                label={t("Reset code")}
                placeholder={t("Paste the code from your email")}
                value={token}
                onChangeText={(v) => {
                  setToken(v);
                  setError(null);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
              <PasswordField
                label={t("New password")}
                placeholder={t("Your password")}
                hint={t("At least 6 characters")}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  setError(null);
                }}
                visible={showPassword}
                onToggleVisible={() => setShowPassword((s) => !s)}
                editable={!loading}
              />
              <TextField
                label={t("Confirm new password")}
                placeholder={t("Your password")}
                value={confirm}
                onChangeText={(v) => {
                  setConfirm(v);
                  setError(null);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </View>

            {error ? (
              <Notice tone="error" style={styles.error}>
                {error}
              </Notice>
            ) : null}

            <Button
              label={t("Reset password")}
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
  fields: { gap: 12, marginTop: 20 },
  error: { marginTop: 12 },
  doneAction: { marginTop: 24 },
});
