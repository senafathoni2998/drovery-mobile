import React from "react";
import { StyleSheet, View } from "react-native";
import { Card, IconBubble, Text } from "@/components/ui";
import type { IoniconName } from "@/components/ui";
import { t } from "@/i18n";
import { colors } from "@/styles/common";
import { useUserStats } from "@/features/profile/hooks/useUserStats";

interface StatCardProps {
  icon: IoniconName;
  label: string;
  value: string;
}

export function StatsSection() {
  const { data: stats } = useUserStats();

  return (
    <View style={styles.container}>
      <StatCard icon="cube-outline" label={t("Total orders")} value={String(stats?.total ?? "—")} />
      <StatCard icon="checkmark-circle-outline" label={t("Completed")} value={String(stats?.completed ?? "—")} />
    </View>
  );
}

function StatCard({ icon, label, value }: StatCardProps) {
  return (
    <Card style={styles.card}>
      <IconBubble icon={icon} iconSize={22} />
      <View style={styles.info}>
        <Text style={styles.value} accessibilityLabel={value === "—" ? t("Not known") : undefined}>
          {value}
        </Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 12,
  },
  card: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  value: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: "800",
    color: colors.text.primary,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
});
