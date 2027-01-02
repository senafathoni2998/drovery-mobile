import { t } from "@/i18n";
import { colors, palette, radius, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Animated, Text } from "@/components/ui";
import { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUnreadCount } from "@/features/notifications/hooks/useUnreadCount";

// The greeting and the name run beside the bell: 44 wide, 16 from the edge, which the
// header's own 16 padding already covers; the rest plus a gap is kept clear. A line that
// reaches under the bell is drawn over it and takes its taps.
const BELL_CLEARANCE = 52;

interface HeaderSectionProps {
  userName: string;
  activeCount: number;
}

/**
 * The greeting panel at the top of the home tab. It runs up behind the status bar,
 * so it adds the top inset itself (once); the green disc moves down with it.
 */
export function HeaderSection({ userName, activeCount }: HeaderSectionProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { count: unreadCount } = useUnreadCount();

  return (
    <Animated.View
      entering={FadeIn.duration(500).springify()}
      style={[styles.header, { paddingTop: 12 + insets.top }]}
    >
      <View style={[styles.disc, { top: -100 + insets.top }]} />
      <Text style={[styles.brand, { top: 20 + insets.top }]}>Drovery</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unreadCount > 0 ? t("Notifications, {count} unread", { count: unreadCount > 9 ? "9+" : unreadCount }) : t("Notifications")}
        onPress={() => router.push("/notifications")}
        style={[styles.bell, { top: 64 + insets.top }]}
      >
        <Ionicons name="notifications-outline" size={22} color={colors.text.primary} />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
          </View>
        )}
      </Pressable>

      <View style={styles.location}>
        <Ionicons name="location-outline" size={20} color={colors.primary.DEFAULT} />
        <Text style={styles.locationText}>Jakarta</Text>
      </View>

      <Text style={styles.greeting}>{t("Good day,")}</Text>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.name}>
        {userName}
      </Text>
      {activeCount > 0 ? (
        <View style={styles.countRow}>
          <Text style={styles.count}>
            {activeCount === 1 ? t("1 active delivery") : t("{count} active deliveries", { count: activeCount })}
          </Text>
          <View style={styles.rule} />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  disc: {
    position: "absolute",
    right: -80,
    width: 220,
    height: 220,
    borderRadius: radius.pill,
    backgroundColor: colors.primary.DEFAULT,
  },
  brand: {
    position: "absolute",
    right: 18,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: colors.white,
  },
  bell: {
    position: "absolute",
    right: 16,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.white,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.error,
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.white,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    height: 44,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  locationText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.text.primary,
  },
  greeting: {
    marginTop: 18,
    marginLeft: 4,
    marginRight: BELL_CLEARANCE,
    fontSize: 15,
    lineHeight: 20,
    color: colors.text.muted,
  },
  name: {
    marginLeft: 4,
    marginRight: BELL_CLEARANCE,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: colors.text.primary,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
    marginHorizontal: 4,
  },
  count: {
    ...textStyles.small,
    fontWeight: "700",
    color: colors.primary.dark,
  },
  rule: {
    flex: 1,
    height: 1,
    backgroundColor: palette.hairline,
  },
});
