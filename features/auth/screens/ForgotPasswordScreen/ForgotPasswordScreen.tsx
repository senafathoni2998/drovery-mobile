import { useRouter } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { AuthHero, ScreenScroll, Button, Text, TextField } from "@/components/ui";
import { passwordApi } from "@/features/auth/services/passwordApi";
import { reasonOf } from "@/hooks/useLoaded";
import { authStyles } from "../LoginScreen/LoginScreen.styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    const trimmed = email.trim();
    if (!trimmed) return setError("Email is required");
    if (!EMAIL_RE.test(trimmed)) return setError("Enter a valid email");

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
    <KeyboardAvoidingView
      style={authStyles.page}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero payload="lock" onBack={() => router.replace("/login")} backLabel="Back to login" />

        <View style={authStyles.body}>
          {sent ? (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                Check your email
              </Text>
              <Text style={authStyles.subline}>
                {`If an account exists for ${email.trim()}, we've sent a reset link. Open it on this device, or enter the reset code manually.`}
              </Text>
              <Button
                label="Enter reset code"
                onPress={() => router.replace("/reset-password")}
                style={styles.sentAction}
              />
              <Button
                variant="text"
                size="sm"
                label="Back to login"
                onPress={() => router.replace("/login")}
                style={authStyles.textAction}
              />
            </>
          ) : (
            <>
              <Text accessibilityRole="header" style={authStyles.heading}>
                Forgot password?
              </Text>
              <Text style={authStyles.subline}>
                {"Enter your email and we'll send you a reset link."}
              </Text>
              <View style={styles.field}>
                <TextField
                  label="Email"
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
                label="Send reset link"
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
  field: { marginTop: 20 },
  sentAction: { marginTop: 24 },
});
