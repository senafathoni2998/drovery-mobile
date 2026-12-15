import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, DottedLine, Chip, EmptyState, IconBubble, ScreenHeader, Text, useBottomPadding } from "@/components/ui";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useRecurringDeliveries } from "@/features/recurring/hooks/useRecurringDeliveries";
import type { RecurringDelivery } from "@/features/recurring/services/recurringApi";

// ── Helpers ─────────────────────────────────────────────────────────────────

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatCadence(item: RecurringDelivery): string {
  if (item.freq === "WEEKLY") {
    const days = [...item.daysOfWeek]
      .sort((a, b) => a - b)
      .map((d) => DAY_LABELS[d] ?? "")
      .filter(Boolean)
      .join(", ");
    return `Weekly · ${days || "—"} · ${item.timeOfDay}`;
  }
  return `Daily · ${item.timeOfDay}`;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function RecurringDeliveriesScreen() {
  const bottom = useBottomPadding();
  const { data, loading, error, refetch, pause, resume, remove } =
    useRecurringDeliveries();

  const handleToggle = async (item: RecurringDelivery) => {
    try {
      if (item.active) {
        await pause(item.id);
      } else {
        await resume(item.id);
      }
    } catch (err: any) {
      Alert.alert(
        "Error",
        err?.message ??
          `Failed to ${item.active ? "pause" : "resume"} this schedule`,
      );
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Schedule",
      "Are you sure you want to delete this recurring delivery? This stops all future deliveries.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await remove(id);
            } catch {
              Alert.alert("Error", "Failed to delete this schedule");
            }
          },
        },
      ],
    );
  };

  return (
    <View style={s.root}>
      <ScreenHeader title="Recurring deliveries" />

      <ScrollView
        testID="recurring-scroll"
        contentContainerStyle={[s.scrollContent, { paddingBottom: bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={s.loadingState}>
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          </View>
        ) : error ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon="alert-circle-outline"
              title="Couldn't load schedules"
              message={error}
              actionLabel="Try again"
              onAction={refetch}
            />
          </Animated.View>
        ) : data.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon="repeat"
              title="No recurring deliveries"
              message="Scheduled deliveries you set up will appear here."
            />
          </Animated.View>
        ) : (
          data.map((item, index) => (
            <Animated.View key={item.id} entering={FadeInRight.delay(index * 80).duration(400)}>
              <RecurringCard
                item={item}
                onToggle={() => handleToggle(item)}
                onDelete={() => handleDelete(item.id)}
              />
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// ── RecurringCard ─────────────────────────────────────────────────────────────

function RecurringCard({
  item,
  onToggle,
  onDelete,
}: {
  item: RecurringDelivery;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <Card style={s.card}>
      <View style={s.cardTop}>
        <IconBubble icon="repeat" size={44} iconSize={22} />
        <Text style={s.cardReceiver} numberOfLines={1}>
          {item.receiver}
        </Text>
        <Chip
          testID={`recurring-status-${item.id}`}
          label={item.active ? "Active" : "Paused"}
          tone={item.active ? "success" : "neutral"}
          style={s.status}
        />
      </View>

      {/* Route summary */}
      <View style={s.route}>
        <View style={s.routeStop}>
          <View style={s.routeRail}>
            <View style={s.routeDot} />
            <DottedLine testID="route-connector" style={s.routeLine} />
          </View>
          <View style={[s.routeText, s.routeTextFrom]}>
            <Text style={s.routeCaption}>From</Text>
            <Text style={s.routeAddress}>{item.fromAddress}</Text>
          </View>
        </View>
        <View style={s.routeStop}>
          <View style={s.routeRail}>
            <Ionicons name="location-outline" size={22} color={colors.orange} />
          </View>
          <View style={s.routeText}>
            <Text style={s.routeCaption}>To</Text>
            <Text style={s.routeAddress}>{item.toAddress}</Text>
          </View>
        </View>
      </View>

      {/* Cadence */}
      <View style={s.cadence}>
        <MaterialIcons name="schedule" size={18} color={palette.greenDark} />
        <Text style={s.cadenceText}>{formatCadence(item)}</Text>
      </View>

      <View style={s.cardActions}>
        <Button
          variant="text"
          size="sm"
          flush
          label={item.active ? "Pause" : "Resume"}
          onPress={onToggle}
          style={s.actionButton}
        />
        <Button
          variant="text"
          size="sm"
          flush
          danger
          label="Delete"
          icon="trash-outline"
          onPress={onDelete}
          style={s.actionButton}
        />
      </View>
    </Card>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: spacing.xs,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: spacing.xxxl * 2,
  },
  // Card
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingTop: 14,
    paddingBottom: spacing.sm,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  // The shared chip pins itself to the top; the head row centres it with the title.
  status: {
    alignSelf: "center",
  },
  cardReceiver: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  route: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  routeStop: {
    flexDirection: "row",
    gap: spacing.md,
  },
  routeRail: {
    width: 24,
    alignItems: "center",
    paddingTop: 3,
  },
  routeDot: {
    width: 14,
    height: 14,
    borderWidth: 4,
    borderColor: palette.greenGraphic,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
  },
  routeLine: {
    marginVertical: spacing.xs,
  },
  routeText: {
    flex: 1,
    minWidth: 0,
  },
  routeTextFrom: {
    paddingBottom: 14,
  },
  routeCaption: textStyles.small,
  routeAddress: {
    ...textStyles.bodyStrong,
    color: colors.text.primary,
  },
  cadence: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.note,
    backgroundColor: palette.ground,
  },
  cadenceText: {
    ...textStyles.label,
    flex: 1,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  actionButton: {
    minWidth: 44,
  },
});
