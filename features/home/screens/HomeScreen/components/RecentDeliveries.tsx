import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { Animated, IconBubble, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors } from "@/styles/common";
import type { RecentItem } from "../HomeScreen.types";
import { SectionHeader } from "./SectionHeader";

interface RecentDeliveriesProps {
  items: RecentItem[];
}

function RecentRow({ item }: { item: RecentItem }) {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      style={styles.row}
      onPress={() => router.push({ pathname: "/delivery-detail", params: { id: item.deliveryId } })}
    >
      <IconBubble icon="checkmark" iconSize={22} tone="neutral" />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          ID {item.id}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {item.sub}
        </Text>
      </View>
    </Pressable>
  );
}

export function RecentDeliveries({ items }: RecentDeliveriesProps) {
  const router = useRouter();

  if (items.length === 0) return null;

  return (
    <Animated.View entering={FadeInDown.delay(200).duration(500).springify()}>
      <SectionHeader
        title={t("Recent deliveries")}
        action={{ label: t("See history"), onPress: () => router.push("/orders?tab=completed") }}
      />
      <View style={styles.list}>
        {items.map((item) => (
          <RecentRow key={item.id} item={item} />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
    marginHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: colors.text.primary,
  },
  sub: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
});
