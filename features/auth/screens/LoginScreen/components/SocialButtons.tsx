import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui";
import { colors, radius } from "@/styles/common";

function Provider({ icon, label }: { icon: "logo-google" | "logo-apple"; label: string }) {
  return (
    <View style={styles.button}>
      <Ionicons name={icon} size={18} color={colors.text.primary} />
      <Text style={styles.buttonLabel}>{label}</Text>
    </View>
  );
}

/**
 * The "or" divider and the Google / Apple buttons under the log in and sign up
 * forms. They are not wired to a provider yet, so they are drawn as plain views, not
 * buttons, and the whole block is hidden from screen readers rather than promising
 * an action that does not exist.
 */
export function SocialButtons() {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.line} />
      </View>
      <View style={styles.buttons}>
        <Provider icon="logo-google" label="Google" />
        <Provider icon="logo-apple" label="Apple" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border.DEFAULT,
  },
  dividerText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.white,
  },
  buttonLabel: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    textAlign: "center",
    color: colors.text.primary,
  },
});
