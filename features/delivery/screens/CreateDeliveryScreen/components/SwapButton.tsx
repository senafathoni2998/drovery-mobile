import React from "react";
import { View } from "react-native";
import { Button } from "@/components/ui";
import { styles } from "../CreateDeliveryScreen.styles";

interface SwapButtonProps {
  onPress?: () => void;
}

export function SwapButton({ onPress }: SwapButtonProps) {
  return (
    <View style={styles.swapButtonContainer}>
      <Button label="Swap" variant="secondary" size="sm" icon="swap-vertical" onPress={onPress} />
    </View>
  );
}
