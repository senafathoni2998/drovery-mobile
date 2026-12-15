import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { IconBubble, StatusChip, Text } from "@/components/ui";
import { colors, radius } from "@/styles/common";
import type { DeliveryItem } from "../OrdersScreen.types";

interface DeliveryCardProps {
  item: DeliveryItem;
}

export function DeliveryCard({ item }: DeliveryCardProps) {
  const router = useRouter();

  const handlePress = () => {
    router.push({ pathname: "/delivery-detail", params: { id: item.deliveryId } });
  };

  return (
    <Pressable accessibilityRole="button" style={styles.card} onPress={handlePress}>
      <IconBubble icon="cube-outline" iconSize={22} />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.small} numberOfLines={1}>
          ID {item.id}
        </Text>
        <View style={styles.statusRow}>
          <StatusChip status={item.status} />
          {item.subtitle ? <Text style={[styles.small, styles.subtitle]}>{item.subtitle}</Text> : null}
        </View>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 14,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 6,
    marginTop: 8,
  },
  subtitle: {
    flexShrink: 1,
  },
});
