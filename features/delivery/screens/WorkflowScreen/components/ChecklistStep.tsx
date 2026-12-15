import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { colors, palette, radius, textStyles } from "@/styles/common";
import type { ChecklistStepData } from "../../../workflow/types";

interface Props {
  step: ChecklistStepData;
  onReady: (ready: boolean) => void;
}

export function ChecklistStep({ step, onReady }: Props) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    onReady(step.items.every((item) => next[item.id]));
  };

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>
      <View style={styles.items}>
        {step.items.map((item) => {
          const isChecked = !!checked[item.id];
          return (
            <Pressable
              key={item.id}
              accessibilityRole="checkbox"
              accessibilityLabel={item.label}
              accessibilityState={{ checked: isChecked }}
              style={[styles.item, isChecked && styles.itemChecked]}
              onPress={() => toggle(item.id)}
            >
              <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                {isChecked && (
                  <Ionicons name="checkmark" size={16} color={palette.white} />
                )}
              </View>
              <Text style={styles.itemLabel}>{item.label}</Text>
            </Pressable>
          );
        })}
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
  items: {
    gap: 8,
    marginTop: 16,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.input,
    backgroundColor: colors.white,
  },
  itemChecked: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.mint,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.outline,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.DEFAULT,
  },
  itemLabel: {
    ...textStyles.bodyStrong,
    flex: 1,
  },
});
