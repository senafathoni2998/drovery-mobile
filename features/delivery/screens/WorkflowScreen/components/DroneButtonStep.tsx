import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { t } from "@/i18n";
import { colors, palette, radius, textStyles } from "@/styles/common";
import type { DroneButtonStepData } from "../../../workflow/types";

interface Props {
  step: DroneButtonStepData;
}

export function DroneButtonStep({ step }: Props) {
  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      {/* The physical button on the drone, drawn as concentric rings */}
      <View
        style={styles.ringOuter}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.ringMiddle}>
          <View style={styles.buttonWrap}>
            <View style={styles.buttonShadow} />
            <View style={styles.button}>
              <Ionicons name={step.icon as any} size={30} color={palette.white} />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.pill}>
        <Text style={styles.pillText}>{t("Physical drone button")}</Text>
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
  ringOuter: {
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    width: 168,
    height: 168,
    marginTop: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
  },
  ringMiddle: {
    alignItems: "center",
    justifyContent: "center",
    width: 116,
    height: 116,
    borderRadius: radius.pill,
    backgroundColor: palette.mintDeep,
  },
  buttonWrap: {
    width: 68,
    height: 73,
    paddingBottom: 5,
  },
  // The hard 5 dp foot of the button: a second circle behind it, offset down.
  buttonShadow: {
    position: "absolute",
    top: 5,
    left: 0,
    width: 68,
    height: 68,
    borderRadius: radius.pill,
    backgroundColor: palette.greenDark,
  },
  button: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: palette.green,
  },
  pill: {
    alignSelf: "center",
    marginTop: 16,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.warningSoft,
  },
  pillText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.warning,
  },
});
