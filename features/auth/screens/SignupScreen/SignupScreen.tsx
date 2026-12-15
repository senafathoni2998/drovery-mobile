import { useRouter } from "expo-router";
import React from "react";
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { AuthHero, ScreenScroll, Button, PasswordField, Text, TextField } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { colors } from "@/styles/common";
import { authStyles } from "../LoginScreen/LoginScreen.styles";
import { SocialButtons } from "../LoginScreen/components/SocialButtons";

// Types
type FormErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

type FormData = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

// Initial State
const initialFormData: FormData = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

// Validation Rules
const validationRules = {
  nameRequired: "Name is required",
  nameMinLength: "Min. 2 characters",
  emailRequired: "Email is required",
  emailInvalid: "Enter a valid email",
  passwordRequired: "Password is required",
  passwordMinLength: "Min. 6 characters",
  confirmPasswordRequired: "Please confirm your password",
  confirmPasswordMismatch: "Passwords do not match",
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

    if (!formData.name) {
      next.name = validationRules.nameRequired;
    } else if (formData.name.length < 2) {
      next.name = validationRules.nameMinLength;
    }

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
    const result = await signup(formData.name.trim(), formData.email.trim(), formData.password);
    setLoading(false);
    if (result.success) {
      Alert.alert("Success", "Account created successfully!", [
        { text: "OK", onPress: () => router.replace("/(tabs)") },
      ]);
    } else {
      Alert.alert("Signup Failed", result.error || "Please try again");
    }
  };

  const goToLogin = () => router.replace("/login");

  // Render
  return (
    <KeyboardAvoidingView
      style={authStyles.page}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenScroll testID="auth-scroll" bottom={20}>
        <AuthHero height={176} drone={{ x: 296, y: 50, scale: 0.7 }} brand />

        <View style={styles.body}>
          <Text accessibilityRole="header" style={authStyles.heading}>
            Create account
          </Text>
          <Text style={authStyles.subline}>Sign up to get started</Text>

          <View style={authStyles.fields}>
            <TextField
              label="Full name"
              placeholder="Enter your full name"
              value={formData.name}
              error={errors.name}
              onChangeText={(v) => updateField("name", v)}
              editable={!loading}
              autoCapitalize="words"
            />
            <TextField
              label="Email"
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
              label="Password"
              placeholder="Your password"
              hint="Min. 6 characters"
              value={formData.password}
              error={errors.password}
              visible={showPassword}
              onToggleVisible={() => setShowPassword(!showPassword)}
              onChangeText={(v) => updateField("password", v)}
              editable={!loading}
            />
            <PasswordField
              label="Confirm password"
              placeholder="Your password"
              value={formData.confirmPassword}
              error={errors.confirmPassword}
              visible={showConfirmPassword}
              onToggleVisible={() => setShowConfirmPassword(!showConfirmPassword)}
              onChangeText={(v) => updateField("confirmPassword", v)}
              editable={!loading}
            />
          </View>

          <Button
            label="Create account"
            onPress={handleSubmit}
            loading={loading}
            style={authStyles.action}
          />

          <SocialButtons />

          <View style={styles.signin}>
            <Text style={styles.signinText}>Already have an account?</Text>
            <Button variant="text" size="sm" label="Log in" onPress={goToLogin} />
          </View>

          <Text style={styles.terms}>
            By continuing, you agree to our <Text style={styles.termsLink}>Terms</Text> and{" "}
            <Text style={styles.termsLink}>Privacy Policy</Text>.
          </Text>
        </View>
      </ScreenScroll>
    </KeyboardAvoidingView>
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
