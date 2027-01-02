import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { Animated, IconBubble, StatusChip, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, palette, radius } from "@/styles/common";
import type { Delivery } from "../HomeScreen.types";
import { SectionHeader } from "./SectionHeader";

interface ActiveDeliveriesProps {
  deliveries: Delivery[];
}

function DeliveryRow({ delivery }: { delivery: Delivery }) {
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      style={styles.row}
      onPress={() => router.push({ pathname: "/delivery-detail", params: { id: delivery.deliveryId } })}
    >
      <IconBubble icon="cube-outline" iconSize={22} />
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {delivery.title}
          </Text>
          <Text style={styles.id}>{delivery.id}</Text>
        </View>
        <View style={styles.statusRow}>
          <StatusChip status={delivery.status} />
          <Text style={styles.time} numberOfLines={1}>
            {delivery.when?.text}
          </Text>
        </View>
        <View style={styles.progressBg}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${delivery.progress}%`,
                // Amber for an exception (e.g. RETURNING) so the bar doesn't read as
                // normal happy-path progress.
                backgroundColor: delivery.exception ? colors.warning : palette.greenGraphic,
              },
            ]}
          />
        </View>
      </View>
    </Pressable>
  );
}

export function ActiveDeliveries({ deliveries }: ActiveDeliveriesProps) {
  const router = useRouter();

  return (
    <Animated.View entering={FadeInDown.delay(200).duration(500).springify()}>
      <SectionHeader
        title={t("Active deliveries")}
        action={{ label: t("View all"), onPress: () => router.push("/orders?tab=current") }}
      />
      <View style={styles.list}>
        {deliveries.map((delivery) => (
          <DeliveryRow key={delivery.id} delivery={delivery} />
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
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: colors.text.primary,
  },
  id: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
  },
  time: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
  progressBg: {
    height: 6,
    marginTop: 8,
    borderRadius: radius.pill,
    overflow: "hidden",
    backgroundColor: colors.mint,
  },
  progressFill: {
    height: "100%",
    borderRadius: radius.pill,
  },
});
