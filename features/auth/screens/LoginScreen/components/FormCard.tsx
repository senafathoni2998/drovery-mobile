import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, PasswordField, TextField } from "@/components/ui";
import { authStyles } from "../LoginScreen.styles";
import { t } from "@/i18n";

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
  onUpdateField: <K extends keyof FormData>(field: K, value: string) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
  onForgotPassword: () => void;
}

/** The log in form: the fields, a way out for a forgotten password, and the main action. */
export function FormCard({
  formData,
  errors,
  loading,
  showPassword,
  onUpdateField,
  onTogglePassword,
  onSubmit,
  onForgotPassword,
}: FormCardProps) {
  return (
    <>
      <View style={authStyles.fields}>
        <TextField
          label={t("Email")}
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
          label={t("Password")}
          placeholder={t("Your password")}
          value={formData.password}
          error={errors.password}
          visible={showPassword}
          onToggleVisible={onTogglePassword}
          onChangeText={(v) => onUpdateField("password", v)}
          editable={!loading}
        />
      </View>

      <View style={styles.row}>
        <Button variant="text" size="sm" label={t("Forgot password?")} onPress={onForgotPassword} />
      </View>

      <Button label={t("Log in")} onPress={onSubmit} loading={loading} style={styles.submit} />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "flex-end",
    marginTop: 6,
  },
  submit: {
    marginTop: 6,
  },
});
