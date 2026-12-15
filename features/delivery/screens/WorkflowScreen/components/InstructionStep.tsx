import React from "react";
import { StyleSheet, View } from "react-native";
import { DroneArt } from "@/components/ui";
import { Text } from "@/components/ui/Text";
import { colors, radius, textStyles } from "@/styles/common";
import type { InstructionStepData } from "../../../workflow/types";

interface Props {
  step: InstructionStepData;
}

export function InstructionStep({ step }: Props) {
  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>
      <View style={styles.art}>
        <DroneArt width={220} payload="parcel" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  instruction: {
    ...textStyles.body,
    lineHeight: 22,
    marginTop: 12,
    color: colors.text.muted,
  },
  art: {
    marginTop: 18,
    paddingVertical: 14,
    alignItems: "center",
    borderRadius: radius.tile,
    backgroundColor: colors.mint,
  },
});
