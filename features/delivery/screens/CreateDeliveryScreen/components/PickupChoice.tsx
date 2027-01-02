import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import { t } from "@/i18n";
import { radius, selectionColors, textStyles } from "@/styles/common";

interface PickupChoiceProps {
  /** Whether a time is being chosen. Without one, the drone comes as soon as possible. */
  later: boolean;
  onChange: (later: boolean) => void;
}

const CHOICES = [
  { later: false, get label() { return t("Now"); }, get hint() { return t("As soon as possible"); }, icon: "flash-outline" },
  { later: true, get label() { return t("Later"); }, get hint() { return t("Choose a time"); }, icon: "calendar-outline" },
] as const;

/** When the drone comes: now, which is what most people want, or at a time of their own. */
export function PickupChoice({ later, onChange }: PickupChoiceProps) {
  return (
    <View style={s.row} accessibilityRole="radiogroup" accessibilityLabel={t("Pickup time")}>
      {CHOICES.map((choice) => {
        const isChosen = later === choice.later;
        const paint = selectionColors(isChosen);
        return (
          <Pressable
            key={choice.label}
            accessibilityRole="radio"
            accessibilityLabel={`${choice.label}, ${choice.hint}`}
            accessibilityState={{ checked: isChosen }}
            onPress={() => onChange(choice.later)}
            style={[s.tile, { backgroundColor: paint.backgroundColor, borderColor: paint.borderColor }]}
          >
            <Ionicons name={choice.icon} size={22} color={paint.color} />
            <View style={s.text}>
              <Text style={[s.label, { color: paint.color }]}>{choice.label}</Text>
              <Text style={textStyles.small}>{choice.hint}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
  tile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderRadius: radius.tile,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
  },
});
