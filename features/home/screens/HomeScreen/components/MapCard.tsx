import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, textStyles } from "@/styles/common";

export function MapCard() {
  const handleOpenMap = () => {
    // TODO: Implement map opening logic
  };

  return (
    <Animated.View entering={FadeInDown.delay(200).duration(500).springify()} style={styles.section}>
      <View style={styles.mapCard}>
        <View style={styles.mapHeader}>
          <View style={styles.mapTitleRow}>
            <Ionicons name="navigate" size={20} color={colors.primary.DEFAULT} />
            <Text style={styles.mapTitle}>Nearby drop points</Text>
          </View>
          <Pressable accessibilityRole="button" style={styles.mapButton} onPress={handleOpenMap}>
            <Text style={styles.mapButtonText}>Open map</Text>
          </Pressable>
        </View>
        <View style={styles.mapPlaceholder}>
          <Ionicons name="map-outline" size={40} color={colors.text.muted} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
    marginHorizontal: 16,
  },
  mapCard: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    overflow: "hidden",
  },
  mapHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  mapTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapTitle: {
    ...textStyles.label,
  },
  mapButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.outline,
  },
  mapButtonText: {
    ...textStyles.label,
  },
  mapPlaceholder: {
    height: 144,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.neutral,
  },
});
