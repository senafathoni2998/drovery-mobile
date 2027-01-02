import React from "react";
import { View } from "react-native";
import { Button } from "@/components/ui";
import { styles } from "../CreateDeliveryScreen.styles";
import { t } from "@/i18n";

interface SwapButtonProps {
  onPress?: () => void;
}

export function SwapButton({ onPress }: SwapButtonProps) {
  return (
    <View style={styles.swapButtonContainer}>
      <Button label={t("Swap")} variant="secondary" size="sm" icon="swap-vertical" onPress={onPress} />
    </View>
  );
}
