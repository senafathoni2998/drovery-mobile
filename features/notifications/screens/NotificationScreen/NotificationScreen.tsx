import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import {
  Animated,
  Button,
  EmptyState,
  IconBubble,
  LoadProblem,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { FadeInDown } from "react-native-reanimated";
import { localeTag, t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { useNotifications } from "../../hooks/useNotifications";
import { notificationRoute } from "../../notificationRoute";
import type { ApiNotification } from "@/services/api/types";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t("Just now");
  if (mins < 60) return t("{n} min ago", { n: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t("{n}h ago", { n: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 7) return days === 1 ? t("1 day ago") : t("{n} days ago", { n: days });
  return new Date(dateStr).toLocaleDateString(localeTag());
}

function NotificationItem({
  item,
  first,
  onPress,
}: {
  item: ApiNotification;
  first: boolean;
  onPress: (item: ApiNotification) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      // A label on the dot would not be announced from inside the button, so
      // "Unread" is part of the row's own label. Read rows keep their derived name.
      accessibilityLabel={
        item.read
          ? undefined
          : `${t("Unread")}. ${item.title}. ${item.body}. ${timeAgo(item.createdAt)}`
      }
      style={[styles.row, !first && styles.rowDivider, !item.read && styles.rowUnread]}
      onPress={() => onPress(item)}
    >
      <IconBubble
        icon="notifications-outline"
        size={40}
        iconSize={20}
        tone={item.read ? "neutral" : "mint"}
      />
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, !item.read && styles.titleUnread]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
        </View>
        <Text style={styles.body} numberOfLines={2}>
          {item.body}
        </Text>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.dotSlot, !item.read && styles.unreadDot]}
      />
    </Pressable>
  );
}

export function NotificationScreen() {
  const router = useRouter();
  const { data, error, refetch, markAsRead, markAllAsRead } = useNotifications();

  // It loads when the screen opens, and again each time it comes back into view.
  const hasOpened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpened.current) void refetch();
      hasOpened.current = true;
    }, [refetch])
  );

  const unreadCount = data?.filter((n) => !n.read).length ?? 0;

  const open = (item: ApiNotification) => {
    if (!item.read) void markAsRead(item.id);
    const route = notificationRoute(item.data);
    if (route) router.push(route);
  };

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={t("Notifications")}
        onBack={() => router.back()}
        right={
          unreadCount > 0 ? (
            <Button
              variant="text"
              size="sm"
              label={t("Read all")}
              color={palette.greenDark}
              onPress={markAllAsRead}
            />
          ) : undefined
        }
      />

      {error ? (
        <LoadProblem
          what={t("your notifications")}
          reason={error}
          isStale={!!data}
          onRetry={refetch}
          style={data ? styles.stale : undefined}
        />
      ) : null}
      {!data ? (
        error ? null : (
          <ActivityIndicator
            size="large"
            color={colors.primary.DEFAULT}
            accessibilityLabel={t("Loading notifications")}
            style={styles.spinner}
          />
        )
      ) : data.length === 0 ? (
        <Animated.View entering={FadeInDown.delay(200).duration(500)}>
          <EmptyState
            icon="notifications-off-outline"
            title={t("No notifications yet")}
            message={t("You'll see delivery updates and alerts here")}
          />
        </Animated.View>
      ) : (
        <ScreenScroll testID="notifications-scroll">
          <Text accessibilityRole="summary" style={styles.summary}>
            {unreadCount > 0
              ? unreadCount === 1
                ? t("1 unread notification")
                : t("{count} unread notifications", { count: unreadCount })
              : t("You're all caught up")}
          </Text>
          <Animated.View
            entering={FadeInDown.delay(200).duration(500)}
            style={styles.list}
          >
            {data.map((item, index) => (
              <NotificationItem
                key={item.id}
                item={item}
                first={index === 0}
                onPress={open}
              />
            ))}
          </Animated.View>
        </ScreenScroll>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  spinner: { marginTop: 60 },
  stale: { marginTop: 12, marginHorizontal: spacing.lg },
  summary: {
    ...textStyles.label,
    color: colors.text.muted,
    marginTop: 14,
    marginHorizontal: 20,
  },
  list: {
    marginTop: 10,
    marginHorizontal: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.white,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  rowUnread: {
    backgroundColor: palette.mintSoft,
  },
  content: { flex: 1, minWidth: 0 },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    color: colors.text.primary,
  },
  titleUnread: { fontWeight: "800" },
  time: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.text.muted,
  },
  body: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  // Always drawn, so the times line up in read and unread rows alike.
  dotSlot: {
    width: 10,
    height: 10,
    marginTop: 6,
    borderRadius: radius.pill,
  },
  unreadDot: {
    backgroundColor: palette.greenGraphic,
  },
});
