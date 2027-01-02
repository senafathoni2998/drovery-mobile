import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, DroneIcon, Text } from "@/components/ui";
import { t } from "@/i18n";
import { palette, textStyles } from "@/styles/common";
import type { Step, StepState } from "../DeliveryDetailScreen.types";

interface StepItemProps {
  step: Step;
  index: number;
  state: StepState;
  /** The last step has no line below it. */
  isLast?: boolean;
  onAction?: (workflowId: string) => void;
  /** Suppress the step's action CTA (e.g. when a dedicated card owns the action). */
  hideAction?: boolean;
}

const STATE_WORD: Record<StepState, string> = {
  get done() { return t("done"); },
  get current() { return t("current step"); },
  get upcoming() { return t("to come"); },
};

/**
 * One step of the delivery timeline: a mark (check, drone, empty ring), the title
 * and, for the current step only, its description and action.
 */
export function StepItem({ step, state, isLast, onAction, hideAction }: StepItemProps) {
  const showActionButton = !!step.action && state === "current" && !hideAction;

  return (
    <View style={[styles.item, isLast ? null : styles.itemSpaced]}>
      {isLast ? null : (
        <View
          style={[styles.line, { backgroundColor: state === "done" ? palette.greenGraphic : palette.handle }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
      )}
      <View
        style={styles.markWrap}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {state === "current" ? <View style={styles.halo} /> : null}
        <View style={[styles.mark, state === "upcoming" ? styles.markUpcoming : styles.markFilled]}>
          {state === "done" ? (
            <Ionicons name="checkmark" size={16} color={palette.white} />
          ) : state === "current" ? (
            <DroneIcon size={16} color={palette.white} />
          ) : null}
        </View>
      </View>
      <View style={styles.content}>
        <Text
          accessibilityLabel={`${step.title}, ${STATE_WORD[state]}`}
          style={[
            styles.title,
            state === "current" && styles.titleCurrent,
            state === "upcoming" && styles.titleUpcoming,
          ]}
        >
          {step.title}
        </Text>
        {state === "current" ? <Text style={styles.desc}>{step.desc}</Text> : null}
        {showActionButton ? (
          <Button
            label={step.action!.label}
            size="sm"
            icon="qr-code-outline"
            onPress={() => onAction?.(step.action!.workflowId)}
            style={styles.action}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    gap: 14,
  },
  itemSpaced: {
    paddingBottom: 18,
  },
  line: {
    position: "absolute",
    left: 13,
    top: 28,
    bottom: 0,
    width: 2,
  },
  markWrap: {
    width: 28,
    height: 28,
  },
  mark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  markFilled: {
    backgroundColor: palette.green,
  },
  markUpcoming: {
    borderWidth: 2,
    borderColor: palette.handle,
    backgroundColor: palette.white,
  },
  // The ring around the current step: a mint disc 5 dp wider than the mark, behind it.
  halo: {
    position: "absolute",
    top: -5,
    left: -5,
    right: -5,
    bottom: -5,
    borderRadius: 19,
    backgroundColor: palette.mint,
  },
  content: {
    flex: 1,
    minWidth: 0,
    paddingTop: 3,
  },
  title: {
    ...textStyles.bodyStrong,
    color: palette.ink,
  },
  titleCurrent: {
    fontWeight: "800",
    color: palette.greenDark,
  },
  titleUpcoming: {
    fontWeight: "500",
    color: palette.inkMuted,
  },
  desc: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
  },
  action: {
    alignSelf: "flex-start",
    marginTop: 12,
  },
});
