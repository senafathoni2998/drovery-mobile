import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { colors, palette, radius, textStyles } from "@/styles/common";
import type { StatusCheckStepData } from "../../../workflow/types";

interface Props {
  step: StatusCheckStepData;
}

export function StatusCheckStep({ step }: Props) {
  const { indicator } = step;

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      {/* The drone's LED, glowing on a dark panel */}
      <View style={styles.panel}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.glow, { backgroundColor: `${indicator.color}40` }]}
        >
          <View style={[styles.led, { backgroundColor: indicator.color }]} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.label}>{indicator.label}</Text>
          <Text style={styles.description}>{indicator.description}</Text>
        </View>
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
  panel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 18,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: radius.tile,
    backgroundColor: palette.ink,
  },
  glow: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  led: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
  },
  texts: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: palette.white,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.onPrimaryMuted,
  },
});
