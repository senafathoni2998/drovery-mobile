import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { Card, ScreenHeader, ScreenScroll, Text, Toggle } from "@/components/ui";
import Animated, { FadeInDown } from "react-native-reanimated";

import { colors, palette, spacing, textStyles } from "@/styles/common";
import { useNotificationPreferences } from "@/features/notifications/hooks/useNotificationPreferences";

type ToggleKey = "pushEnabled" | "deliveryUpdates" | "promotions";

const ROWS: { key: ToggleKey; title: string; subtitle: string }[] = [
  {
    key: "pushEnabled",
    title: "Push notifications",
    subtitle: "Allow Drovery to send push alerts to this device",
  },
  {
    key: "deliveryUpdates",
    title: "Delivery updates",
    subtitle: "Status changes, handoff, and arrival alerts",
  },
  {
    key: "promotions",
    title: "Promotions and offers",
    subtitle: "Discounts, referral rewards, and news",
  },
];

export function NotificationSettingsScreen() {
  const { data, loading, error, update } = useNotificationPreferences();

  const onToggle = async (key: ToggleKey, value: boolean) => {
    try {
      await update({ [key]: value });
    } catch (e) {
      Alert.alert(
        "Couldn't save",
        e instanceof Error ? e.message : "Please try again.",
      );
    }
  };

  return (
    <View style={s.root}>
      <ScreenHeader title="Notification settings" />

      <ScreenScroll testID="notification-settings-scroll" contentContainerStyle={s.scrollContent}>
        {loading && !data ? (
          <ActivityIndicator
            size="large"
            color={colors.primary.DEFAULT}
            style={s.spinner}
          />
        ) : !data ? (
          <Text style={s.errorText}>
            {error ?? "Couldn't load your notification preferences."}
          </Text>
        ) : (
          <>
            <Card style={s.card}>
              {ROWS.map((row, index) => (
                <Animated.View
                  key={row.key}
                  entering={FadeInDown.delay(index * 60).duration(400)}
                  style={[s.row, index > 0 && s.rowDivider]}
                >
                  <View style={s.rowText}>
                    <Text style={s.rowTitle}>{row.title}</Text>
                    <Text style={s.rowSubtitle}>{row.subtitle}</Text>
                  </View>
                  <Toggle
                    value={!!data[row.key]}
                    onValueChange={(v) => onToggle(row.key, v)}
                    accessibilityLabel={row.title}
                  />
                </Animated.View>
              ))}
            </Card>
            <View style={s.note}>
              <Ionicons name="information-circle-outline" size={16} color={colors.text.muted} />
              <Text style={s.noteText}>Changes are saved right away.</Text>
            </View>
          </>
        )}
      </ScreenScroll>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingTop: spacing.md },
  spinner: { marginTop: spacing.xxxl },
  errorText: {
    ...textStyles.small,
    textAlign: "center",
    marginTop: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  card: {
    marginHorizontal: spacing.lg,
    paddingVertical: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  rowText: { flex: 1, minWidth: 0 },
  rowTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  rowSubtitle: textStyles.small,
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 14,
    marginHorizontal: spacing.xl,
  },
  noteText: { ...textStyles.small, flex: 1 },
});
