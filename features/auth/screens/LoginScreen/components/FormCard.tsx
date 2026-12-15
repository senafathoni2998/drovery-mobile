import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, PasswordField, Text, TextField } from "@/components/ui";
import { colors } from "@/styles/common";
import { authStyles } from "../LoginScreen.styles";
import { SocialButtons } from "./SocialButtons";

type FormErrors = {
  email?: string;
  password?: string;
};

type FormData = {
  email: string;
  password: string;
};

interface FormCardProps {
  formData: FormData;
  errors: FormErrors;
  loading: boolean;
  showPassword: boolean;
  remember: boolean;
  onUpdateField: <K extends keyof FormData>(field: K, value: string) => void;
  onTogglePassword: () => void;
  onToggleRemember: () => void;
  onSubmit: () => void;
  onForgotPassword: () => void;
}

/** The log in form: fields, remember me, the main action and the social options. */
export function FormCard({
  formData,
  errors,
  loading,
  showPassword,
  remember,
  onUpdateField,
  onTogglePassword,
  onToggleRemember,
  onSubmit,
  onForgotPassword,
}: FormCardProps) {
  return (
    <>
      <View style={authStyles.fields}>
        <TextField
          label="Email"
          placeholder="you@example.com"
          value={formData.email}
          error={errors.email}
          onChangeText={(v) => onUpdateField("email", v)}
          editable={!loading}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <PasswordField
          label="Password"
          placeholder="Your password"
          value={formData.password}
          error={errors.password}
          visible={showPassword}
          onToggleVisible={onTogglePassword}
          onChangeText={(v) => onUpdateField("password", v)}
          editable={!loading}
        />
      </View>

      <View style={styles.row}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Remember me"
          accessibilityState={{ checked: remember }}
          style={styles.checkbox}
          onPress={onToggleRemember}
        >
          <View style={[styles.box, remember && styles.boxChecked]}>
            {remember && <Ionicons name="checkmark" size={15} color={colors.white} />}
          </View>
          <Text style={styles.checkboxLabel}>Remember me</Text>
        </Pressable>
        <Button variant="text" size="sm" label="Forgot password?" onPress={onForgotPassword} />
      </View>

      <Button label="Log in" onPress={onSubmit} loading={loading} style={styles.submit} />

      <SocialButtons />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
    marginTop: 6,
  },
  checkbox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.DEFAULT,
  },
  checkboxLabel: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.primary,
  },
  submit: {
    marginTop: 6,
  },
});
