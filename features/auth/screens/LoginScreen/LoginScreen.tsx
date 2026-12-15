import { useFocusEffect, useRouter } from "expo-router";
import React, { useState } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { AuthHero, ScreenScroll, Button, Text } from "@/components/ui";
import { colors } from "@/styles/common";
import { useAuth } from "@/contexts/AuthContext";
import { authStyles } from "./LoginScreen.styles";
import { FormCard } from "./components/FormCard";

// Types
type FormErrors = {
  email?: string;
  password?: string;
};

type FormData = {
  email: string;
  password: string;
};

// Initial State
const initialFormData: FormData = {
  email: "",
  password: "",
};

// Validation Rules
const validationRules = {
  emailRequired: "Email is required",
  emailInvalid: "Enter a valid email",
  passwordRequired: "Password is required",
  passwordMinLength: "Min. 6 characters",
};

export function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  // State
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  // Sign-in is the root of the signed-out stack — there is genuinely nothing behind
  // it — so Back exits. Scoped to focus so it stops applying the moment the user
  // moves to signup or forgot-password.
  useFocusEffect(
    React.useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          BackHandler.exitApp();
          return true;
        },
      );
      return () => subscription.remove();
    }, []),
  );

  // Handlers
  const updateField = <K extends keyof FormData>(field: K, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: FormErrors = {};

    if (!formData.email) {
      next.email = validationRules.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      next.email = validationRules.emailInvalid;
    }

    if (!formData.password) {
      next.password = validationRules.passwordRequired;
    } else if (formData.password.length < 6) {
      next.password = validationRules.passwordMinLength;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    const result = await login(formData.email.trim(), formData.password);
    setLoading(false);
    if (result.success) {
      router.replace("/(tabs)");
    } else {
      setErrors({ email: result.error || "Login failed" });
    }
  };

  const goToSignup = () => router.push("/signup");

  // Render
  return (
    <KeyboardAvoidingView
      style={authStyles.page}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero scene="login" brand />

        <View style={authStyles.body}>
          <Text accessibilityRole="header" style={authStyles.heading}>
            Welcome back
          </Text>
          <Text style={authStyles.subline}>Log in to continue</Text>

          <FormCard
            formData={formData}
            errors={errors}
            loading={loading}
            showPassword={showPassword}
            remember={remember}
            onUpdateField={updateField}
            onTogglePassword={() => setShowPassword(!showPassword)}
            onToggleRemember={() => setRemember(!remember)}
            onSubmit={handleSubmit}
            onForgotPassword={() => router.push("/forgot-password")}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Drovery?</Text>
            <Button variant="text" size="sm" label="Create an account" onPress={goToSignup} />
          </View>
        </View>
      </ScreenScroll>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
    paddingTop: 10,
  },
  footerText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
});
