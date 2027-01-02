import { useRouter } from "expo-router";
import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import {
  AuthHero,
  Button,
  KeyboardSpace,
  PasswordField,
  ScreenScroll,
  Text,
  TextField,
} from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/i18n";
import { colors } from "@/styles/common";
import { authStyles } from "../LoginScreen/LoginScreen.styles";

// Types
type FormErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  referralCode?: string;
};

type FormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  referralCode: string;
};

// Initial State
const initialFormData: FormData = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  referralCode: "",
};

// Validation Rules
const validationRules = {
  get nameRequired() { return t("Name is required"); },
  get nameMinLength() { return t("Min. 2 characters"); },
  get emailRequired() { return t("Email is required"); },
  get emailInvalid() { return t("Enter a valid email"); },
  get passwordRequired() { return t("Password is required"); },
  get passwordMinLength() { return t("Min. 6 characters"); },
  get confirmPasswordRequired() { return t("Please confirm your password"); },
  get confirmPasswordMismatch() { return t("Passwords do not match"); },
};

export function SignupScreen() {
  const router = useRouter();
  const { signup } = useAuth();

  // State
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [formData, setFormData] = React.useState<FormData>(initialFormData);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [loading, setLoading] = React.useState(false);

  // No hardware-back handler: Back from the signup form should return to sign-in,
  // never quit the app mid-registration.

  // Handlers
  const updateField = <K extends keyof FormData>(field: K, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = (): boolean => {
    const next: FormErrors = {};

    const name = formData.name.trim();
    if (!name) {
      next.name = validationRules.nameRequired;
    } else if (name.length < 2) {
      next.name = validationRules.nameMinLength;
    }

    const email = formData.email.trim();
    if (!email) {
      next.email = validationRules.emailRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = validationRules.emailInvalid;
    }

    if (!formData.password) {
      next.password = validationRules.passwordRequired;
    } else if (formData.password.length < 6) {
      next.password = validationRules.passwordMinLength;
    }

    if (!formData.confirmPassword) {
      next.confirmPassword = validationRules.confirmPasswordRequired;
    } else if (formData.password !== formData.confirmPassword) {
      next.confirmPassword = validationRules.confirmPasswordMismatch;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    const result = await signup(
      formData.name.trim(),
      formData.email.trim(),
      formData.password,
      formData.referralCode.trim().toUpperCase() || undefined,
    );
    setLoading(false);
    // Signed in, and the app moves on to Home by itself (see AuthGate).
    if (result.success) return;
    if (result.code === "REFERRAL_UNKNOWN") setErrors({ referralCode: result.error });
    else Alert.alert(t("Couldn't create your account"), result.error);
  };

  const goToLogin = () => router.replace("/login");

  // Render
  return (
    <KeyboardSpace style={authStyles.page}>
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero height={176} drone={{ x: 296, y: 50, scale: 0.7 }} brand />

        <View style={styles.body}>
          <Text accessibilityRole="header" style={authStyles.heading}>
            {t("Create account")}
          </Text>
          <Text style={authStyles.subline}>{t("Sign up to get started")}</Text>

          <View style={authStyles.fields}>
            <TextField
              label={t("Full name")}
              placeholder={t("Enter your full name")}
              value={formData.name}
              error={errors.name}
              onChangeText={(v) => updateField("name", v)}
              editable={!loading}
              autoCapitalize="words"
            />
            <TextField
              label={t("Email")}
              placeholder="you@example.com"
              value={formData.email}
              error={errors.email}
              onChangeText={(v) => updateField("email", v)}
              editable={!loading}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <PasswordField
              label={t("Password")}
              placeholder={t("Your password")}
              hint={t("Min. 6 characters")}
              value={formData.password}
              error={errors.password}
              visible={showPassword}
              onToggleVisible={() => setShowPassword(!showPassword)}
              onChangeText={(v) => updateField("password", v)}
              editable={!loading}
            />
            <PasswordField
              label={t("Confirm password")}
              placeholder={t("Your password")}
              value={formData.confirmPassword}
              error={errors.confirmPassword}
              visible={showConfirmPassword}
              onToggleVisible={() => setShowConfirmPassword(!showConfirmPassword)}
              onChangeText={(v) => updateField("confirmPassword", v)}
              editable={!loading}
            />
            <TextField
              label={t("Referral code (optional)")}
              placeholder={t("From the friend who invited you")}
              hint={t("You both get credit once your first paid delivery has arrived.")}
              value={formData.referralCode}
              error={errors.referralCode}
              onChangeText={(v) => updateField("referralCode", v)}
              editable={!loading}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>

          <Button
            label={t("Create account")}
            onPress={handleSubmit}
            loading={loading}
            style={authStyles.action}
          />

          <View style={styles.signin}>
            <Text style={styles.signinText}>{t("Already have an account?")}</Text>
            <Button variant="text" size="sm" label={t("Log in")} onPress={goToLogin} />
          </View>

          <Text style={styles.terms}>
            {t("By continuing, you agree to our")}{" "}
            <Text
              accessibilityRole="link"
              style={styles.termsLink}
              onPress={() => router.push("/terms-privacy")}
            >
              {t("Terms and Privacy Policy")}
            </Text>
            .
          </Text>
        </View>
      </ScreenScroll>
    </KeyboardSpace>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  signin: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  signinText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  terms: {
    paddingVertical: 12,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    color: colors.text.muted,
  },
  termsLink: {
    fontWeight: "700",
    color: colors.primary.dark,
  },
});
