import React from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui";
import { t } from "@/i18n";
import { selectionColors, textStyles } from "@/styles/common";
import { styles } from "../CreateDeliveryScreen.styles";
import { MAX_WEIGHT_KG } from "../validators";

const SIZE_DIMS: Record<string, string> = {
  Small: "20 × 15 × 10 cm",
  Medium: "30 × 20 × 15 cm",
  Large: "40 × 30 × 20 cm",
  XL: "50 × 40 × 25 cm",
};

// The cube grows with the size, so the choice reads at a glance.
const ICON_SIZE: Record<string, number> = { Small: 18, Medium: 22, Large: 26, XL: 30 };

interface PackageSizeSelectorProps {
  sizes: readonly string[];
  selected: string;
  onSelect: (size: string) => void;
  error?: string;
}

export function PackageSizeSelector({
  sizes,
  selected,
  onSelect,
  error,
}: PackageSizeSelectorProps) {
  const dims = SIZE_DIMS[selected];
  const max = MAX_WEIGHT_KG[selected];

  return (
    <View style={styles.inputGroup} accessibilityRole="radiogroup" accessibilityLabel={t("Package size")}>
      <Text style={styles.label}>{t("Package size")}</Text>
      <View style={styles.tileGrid}>
        {sizes.map((size) => {
          const isSelected = selected === size;
          const paint = selectionColors(isSelected);
          return (
            <Pressable
              key={size}
              accessibilityRole="radio"
              accessibilityLabel={t(size)}
              accessibilityState={{ checked: isSelected }}
              onPress={() => onSelect(size)}
              style={[
                styles.tile,
                styles.sizeTile,
                { backgroundColor: paint.backgroundColor, borderColor: paint.borderColor },
              ]}
            >
              <View style={styles.sizeIconBox}>
                <Ionicons name="cube-outline" size={ICON_SIZE[size] ?? 22} color={paint.color} />
              </View>
              <Text style={[styles.sizeLabel, { color: paint.color }]}>{t(size)}</Text>
            </Pressable>
          );
        })}
      </View>
      {dims && max !== undefined ? (
        <Text style={textStyles.small}>{t("Fits {size} and carries up to {max} kg.", { size: dims, max })}</Text>
      ) : null}
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}
