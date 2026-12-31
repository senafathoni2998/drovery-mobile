import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Share, StyleSheet, View } from "react-native";
import {
  Animated,
  Button,
  Card,
  Chip,
  EmptyState,
  IconBubble,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useReferrals } from "@/features/referrals/hooks/useReferrals";
import type { ReferralItem } from "@/features/referrals/services/referralApi";

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ReferralsScreen() {
  const router = useRouter();
  const { data, loading, error, refetch } = useReferrals();

  const handleShare = async () => {
    if (!data) return;
    const reward = formatMoney(data.rewardPerReferral.referee, data.rewardPerReferral.currency);
    try {
      await Share.share({
        message:
          `Join me on Drovery and get ${reward} off your first delivery! ` +
          `Use my referral code: ${data.referralCode}`,
      });
    } catch {
      // User dismissed the share sheet — nothing to do.
    }
  };

  const handleCopy = async () => {
    if (!data) return;
    // expo-clipboard isn't installed, so fall back to the native share sheet
    // (which offers "Copy" alongside other targets) for the bare code.
    try {
      await Share.share({ message: data.referralCode });
    } catch {
      // Dismissed — ignore.
    }
  };

  return (
    <View style={s.root}>
      <ScreenHeader title="Refer and earn" onBack={() => router.back()} />

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
        </View>
      ) : error || !data ? (
        <View style={s.center}>
          <EmptyState
            icon="alert-circle-outline"
            title="Couldn't load referrals"
            message={error ?? "Something went wrong"}
            actionLabel="Try again"
            onAction={refetch}
            style={s.errorState}
          />
        </View>
      ) : (
        <ScreenScroll testID="referrals-scroll">
          {/* ── Referral code panel ── */}
          <Animated.View entering={FadeInDown.duration(400)} style={s.codeCard}>
            <View pointerEvents="none" style={s.circleTop} />
            <View pointerEvents="none" style={s.circleBottom} />
            <Text accessibilityRole="header" style={s.codeLabel}>
              Your referral code
            </Text>
            <Text style={s.codeValue}>{data.referralCode}</Text>
            <View style={s.codeActions}>
              <Button
                label="Copy code"
                variant="onPrimary"
                size="md"
                icon="copy-outline"
                onPress={handleCopy}
                style={s.codeButton}
              />
              <Button
                label="Share"
                variant="secondary"
                size="md"
                icon="share-social-outline"
                color={colors.white}
                onPress={handleShare}
                style={[s.codeButton, s.shareButton]}
              />
            </View>
          </Animated.View>

          {/* ── Reward explainer ── */}
          <Animated.View entering={FadeInDown.delay(80).duration(400)}>
            <Card style={s.rewardCard}>
              <IconBubble
                icon={({ color, size }) => (
                  <MaterialIcons name="card-giftcard" size={size} color={color} />
                )}
                size={44}
                iconSize={22}
              />
              <View style={s.rewardTextWrap}>
                <Text style={s.rewardTitle}>
                  Give{" "}
                  {formatMoney(data.rewardPerReferral.referee, data.rewardPerReferral.currency)}, get{" "}
                  {formatMoney(data.rewardPerReferral.referrer, data.rewardPerReferral.currency)}
                </Text>
                <Text style={s.rewardSubtitle}>
                  Your friend gets credit on their first delivery, and you&apos;re rewarded once they
                  complete it.
                </Text>
              </View>
            </Card>
          </Animated.View>

          {/* ── Stats ── */}
          <Animated.View entering={FadeInDown.delay(160).duration(400)} style={s.statsRow}>
            <StatTile label="Total" value={data.stats.total} color={colors.text.primary} />
            <StatTile label="Pending" value={data.stats.pending} color={colors.warning} />
            <StatTile label="Rewarded" value={data.stats.rewarded} color={colors.primary.dark} />
          </Animated.View>

          {/* ── Referral list ── */}
          <Card style={s.listCard}>
            <Text accessibilityRole="header" style={s.sectionTitle}>
              Your invites
            </Text>
            {data.referrals.length === 0 ? (
              <Animated.View entering={FadeInDown.delay(240).duration(400)}>
                <EmptyState
                  icon={({ color, size }) => (
                    <MaterialIcons name="people-outline" color={color} size={size} />
                  )}
                  title="No referrals yet"
                  message="Share your code to start earning credit for every friend who joins."
                  style={s.emptyState}
                />
              </Animated.View>
            ) : (
              data.referrals.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInRight.delay(240 + index * 60).duration(400)}
                >
                  <ReferralRow item={item} first={index === 0} />
                </Animated.View>
              ))
            )}
          </Card>
        </ScreenScroll>
      )}
    </View>
  );
}

// ── StatTile ──────────────────────────────────────────────────────────────────

function StatTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={s.statTile}>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

// ── ReferralRow ───────────────────────────────────────────────────────────────

function ReferralRow({ item, first }: { item: ReferralItem; first: boolean }) {
  const rewarded = item.status === "REWARDED";
  const name = item.refereeName?.trim() || "Invited friend";
  const initial = name.charAt(0).toUpperCase();
  const dateIso = rewarded && item.rewardedAt ? item.rewardedAt : item.createdAt;
  const datePrefix = rewarded && item.rewardedAt ? "Rewarded" : "Invited";

  return (
    <View style={[s.row, !first && s.rowDivider]}>
      <IconBubble size={40} tone="neutral">
        <Text style={s.avatarText}>{initial}</Text>
      </IconBubble>
      <View style={s.rowBody}>
        <Text style={s.rowName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={s.rowDate}>
          {datePrefix} {formatDate(dateIso)}
        </Text>
      </View>
      {rewarded ? (
        <Chip label="Rewarded" tone="success" icon="checkmark" style={s.rowChip} />
      ) : (
        <Chip label="Pending" tone="warning" style={s.rowChip} />
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorState: {
    paddingTop: 0,
  },
  // Code panel
  codeCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.sheet,
    backgroundColor: palette.greenDark,
    overflow: "hidden",
  },
  circleTop: {
    position: "absolute",
    right: -40,
    top: -56,
    width: 170,
    height: 170,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    opacity: 0.09,
  },
  circleBottom: {
    position: "absolute",
    right: 60,
    bottom: -84,
    width: 150,
    height: 150,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    opacity: 0.07,
  },
  codeLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    color: colors.text.onPrimaryMuted,
  },
  codeValue: {
    marginTop: spacing.sm,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "800",
    letterSpacing: 1.9,
    color: colors.white,
  },
  codeActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: spacing.lg,
  },
  codeButton: {
    flex: 1,
  },
  shareButton: {
    backgroundColor: "transparent",
    borderColor: colors.white,
  },
  // Reward
  rewardCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  rewardTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  rewardTitle: textStyles.h2,
  rewardSubtitle: {
    ...textStyles.small,
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
  },
  // Stats
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  statTile: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: 14,
    borderRadius: radius.tile,
    backgroundColor: colors.white,
  },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
  },
  statLabel: textStyles.small,
  // List
  listCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingBottom: 6,
  },
  sectionTitle: {
    ...textStyles.h2,
    marginBottom: 4,
  },
  emptyState: {
    paddingTop: 24,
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
  avatarText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.text.primary,
  },
  rowChip: {
    alignSelf: "center",
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: colors.text.primary,
  },
  rowDate: textStyles.small,
});
