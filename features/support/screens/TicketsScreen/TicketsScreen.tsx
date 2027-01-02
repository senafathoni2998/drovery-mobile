import { localeTag, t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import {
  Animated,
  BottomBar,
  Button,
  Chip,
  EmptyState,
  IconBubble,
  LoadProblem,
  ScreenHeader,
  ScreenScroll,
  Text,
  type ChipTone,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useTickets } from "@/features/support/hooks/useTickets";
import type { Ticket, TicketStatus } from "@/features/support/services/ticketsApi";

// ── Status presentation ─────────────────────────────────────────────────────

const STATUS_META: Record<TicketStatus, { label: string; tone: ChipTone; icon?: "checkmark" }> = {
  OPEN: { get label() { return t("Open"); }, tone: "active" },
  IN_PROGRESS: { get label() { return t("In progress"); }, tone: "warning" },
  RESOLVED: { get label() { return t("Resolved"); }, tone: "success", icon: "checkmark" },
  CLOSED: { get label() { return t("Closed"); }, tone: "neutral" },
};

function formatUpdated(iso: string | null): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const min = Math.round(diff / 60000);
  if (min < 1) return t("Just now");
  if (min < 60) return t("{n}m ago", { n: min });
  const hr = Math.round(min / 60);
  if (hr < 24) return t("{n}h ago", { n: hr });
  const day = Math.round(hr / 24);
  if (day < 7) return t("{n}d ago", { n: day });
  return new Date(iso).toLocaleDateString(localeTag());
}

// ── Component ─────────────────────────────────────────────────────────────────

export function TicketsScreen() {
  const router = useRouter();
  const { data, error, refetch } = useTickets();

  // An answer moves a ticket up, and changes what it says here.
  const hasOpened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpened.current) void refetch();
      hasOpened.current = true;
    }, [refetch]),
  );

  return (
    <View style={s.root}>
      <ScreenHeader title={t("Support tickets")} onBack={() => router.back()} />

      <ScreenScroll testID="tickets-scroll">
        {error ? (
          <LoadProblem
            what={t("your tickets")}
            reason={error}
            isStale={!!data}
            onRetry={refetch}
            style={data ? s.item : undefined}
          />
        ) : null}
        {!data ? (
          error ? null : (
            <View testID="tickets-loading" style={s.loadingState}>
              <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
            </View>
          )
        ) : data.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon="chatbubbles-outline"
              title={t("No support tickets")}
              message={t("Your conversations with support appear here.")}
            />
          </Animated.View>
        ) : (
          <>
            {data.map((item, index) => (
              <Animated.View
                key={item.id}
                entering={FadeInRight.delay(index * 80).duration(400)}
                style={s.item}
              >
                <TicketCard
                  item={item}
                  onPress={() =>
                    router.push({
                      pathname: "/support-ticket",
                      params: { ticketId: item.id },
                    })
                  }
                />
              </Animated.View>
            ))}
          </>
        )}
      </ScreenScroll>

      <BottomBar>
        <Button
          label={t("Message support")}
          icon="chatbubble-outline"
          onPress={() => router.push("/support-ticket")}
          style={s.write}
        />
      </BottomBar>
    </View>
  );
}

// ── TicketCard ────────────────────────────────────────────────────────────────

function TicketCard({ item, onPress }: { item: Ticket; onPress: () => void }) {
  const meta = STATUS_META[item.status] ?? STATUS_META.OPEN;
  const updated = formatUpdated(item.lastMessageAt ?? item.updatedAt);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.message}, ${meta.label}${updated ? `, ${t("Updated {when}", { when: updated })}` : ""}`}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed ? s.pressed : null]}
    >
      <IconBubble icon="chatbubble-outline" size={44} iconSize={22} />
      <View style={s.cardBody}>
        <Text style={s.cardSubject} numberOfLines={2}>
          {item.message}
        </Text>
        <View style={s.cardMetaRow}>
          <Chip label={meta.label} tone={meta.tone} icon={meta.icon} />
          {updated ? <Text style={s.cardMeta}>{t("Updated {when}", { when: updated })}</Text> : null}
        </View>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
      </View>
    </Pressable>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: spacing.xxxl * 2,
  },
  item: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    paddingVertical: 14,
    paddingLeft: spacing.lg,
    paddingRight: 14,
    borderRadius: radius.card,
    backgroundColor: palette.white,
  },
  pressed: {
    opacity: 0.7,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardSubject: {
    ...textStyles.bodyStrong,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
  },
  cardMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 6,
    marginTop: 10,
  },
  cardMeta: textStyles.small,
  write: {
    flex: 1,
  },
});
