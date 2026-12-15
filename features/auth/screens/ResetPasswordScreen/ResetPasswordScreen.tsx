import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { announce, AuthHero, ScreenScroll, Button, Notice, PasswordField, Text, TextField } from "@/components/ui";
import { passwordApi } from "@/features/auth/services/passwordApi";
import { authStyles } from "../LoginScreen/LoginScreen.styles";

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
      announce("Password updated. You can now log in with your new password.");
    }
  }, [done]);

  const handleSubmit = async () => {
    if (!token.trim()) return setError("Reset code is required");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords don't match");

    setError(null);
    setLoading(true);
    try {
      await passwordApi.resetPassword(token.trim(), password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid or expired reset code. Request a new link.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={authStyles.page}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero payload="key" onBack={() => router.replace("/login")} backLabel="Back to login" />

        <View style={authStyles.body}>
          {done ? (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                Password updated
              </Text>
              <Text style={authStyles.subline}>You can now log in with your new password.</Text>
              <Button
                label="Go to login"
                onPress={() => router.replace("/login")}
                style={styles.doneAction}
              />
            </>
          ) : (
            <>
            <Text accessibilityRole="header" style={authStyles.heading}>
              Set a new password
            </Text>
            <Text style={authStyles.subline}>
              Enter the reset code from your email and choose a new password.
            </Text>

            <View style={styles.fields}>
              <TextField
                label="Reset code"
                placeholder="Paste the code from your email"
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
                label="New password"
                placeholder="Your password"
                hint="At least 6 characters"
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
                label="Confirm new password"
                placeholder="Your password"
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
              label="Reset password"
              onPress={handleSubmit}
              loading={loading}
              style={authStyles.action}
            />
            </>
          )}
        </View>
      </ScreenScroll>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 12, marginTop: 20 },
  error: { marginTop: 12 },
  doneAction: { marginTop: 24 },
});
