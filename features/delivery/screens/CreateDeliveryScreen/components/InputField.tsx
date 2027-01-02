import React from "react";
import { StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, TextField } from "@/components/ui";
import { colors, textStyles } from "@/styles/common";

export interface InputFieldProps {
  label: string;
  /** Kept for callers that still pass one; the redesign draws plain labelled inputs. */
  icon?: keyof typeof MaterialIcons.glyphMap;
  placeholder: string;
  value: string;
  error?: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  editable?: boolean;
  keyboardType?: "default" | "email-address" | "decimal-pad" | "phone-pad";
  /** Under the box, as long as there is no error. */
  hint?: string;
  /** A unit shown at the right end of the box, such as "kg". */
  suffix?: string;
}

export function InputField({
  label,
  placeholder,
  value,
  error,
  onChangeText,
  onBlur,
  editable = true,
  keyboardType = "default",
  suffix,
  hint,
}: InputFieldProps) {
  return (
    <TextField
      label={label}
      placeholder={placeholder}
      placeholderTextColor={colors.text.placeholder}
      value={value}
      error={error}
      hint={hint}
      onChangeText={onChangeText}
      onBlur={onBlur}
      editable={editable}
      keyboardType={keyboardType}
      right={suffix ? <Text style={s.suffix}>{suffix}</Text> : undefined}
    />
  );
}

const s = StyleSheet.create({
  suffix: {
    ...textStyles.body,
    color: colors.text.muted,
    paddingRight: 12,
  },
});
