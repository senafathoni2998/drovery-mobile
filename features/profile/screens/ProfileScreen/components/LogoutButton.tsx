import React from "react";
import { StyleSheet } from "react-native";
import { Button } from "@/components/ui";
import { t } from "@/i18n";

interface LogoutButtonProps {
  onPress: () => void;
}

export function LogoutButton({ onPress }: LogoutButtonProps) {
  return (
    <Button
      label={t("Log out")}
      variant="secondary"
      size="md"
      danger
      icon="log-out-outline"
      onPress={onPress}
      style={styles.button}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    marginHorizontal: 16,
    marginTop: 16,
  },
});
