import React, { useState } from "react";
import { DimensionValue, LayoutChangeEvent, Pressable, View } from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Text } from "@/components/ui";
import { colors, selectionColors, textStyles } from "@/styles/common";
import { styles } from "../CreateDeliveryScreen.styles";
import type { PackageType } from "@/features/delivery/packageTypes";

const COLUMNS = 4;
const GAP = 8;

interface PackageTypeSelectorProps {
  types: PackageType[];
  selected: string[];
  onSelect: (typeId: string) => void;
  /** A heading above the tiles; leave out when the section already has one. */
  label?: string;
  /** A remark at the right end of the heading row. */
  hint?: string;
}

/** Package types as a four-column grid of icon tiles; several can be chosen. */
export function PackageTypeSelector({ types, selected, onSelect, label, hint }: PackageTypeSelectorProps) {
  const [gridWidth, setGridWidth] = useState(0);
  // Measured, so four tiles fill the row exactly whatever the screen width.
  const tileWidth: DimensionValue = gridWidth > 0 ? (gridWidth - GAP * (COLUMNS - 1)) / COLUMNS : "22%";

  return (
    <View style={styles.inputGroup} role="group" accessibilityLabel={label}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          {hint ? <Text style={textStyles.small}>{hint}</Text> : null}
        </View>
      ) : null}
      <View
        style={styles.tileGrid}
        onLayout={(e: LayoutChangeEvent) => setGridWidth(e.nativeEvent.layout.width)}
      >
        {types.map((type) => {
          const isSelected = selected.includes(type.id);
          const paint = selectionColors(isSelected);

          return (
            <Pressable
              key={type.id}
              accessibilityRole="checkbox"
              accessibilityLabel={type.label}
              accessibilityState={{ checked: isSelected }}
              onPress={() => onSelect(type.id)}
              style={[
                styles.tile,
                styles.typeTile,
                {
                  width: tileWidth,
                  backgroundColor: paint.backgroundColor,
                  borderColor: paint.borderColor,
                },
              ]}
            >
              <View
                style={[
                  styles.typeBubble,
                  { backgroundColor: isSelected ? colors.white : colors.mint },
                ]}
              >
                <MaterialIcons name={type.icon} size={20} color={colors.primary.DEFAULT} />
              </View>
              <Text style={[styles.typeLabel, { color: paint.color }]} numberOfLines={1}>
                {type.label}
              </Text>
              {isSelected ? (
                <View style={styles.tick}>
                  <Ionicons name="checkmark" size={11} color={colors.white} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
