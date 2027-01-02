import { localeTag, t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef } from "react";
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
} from "react-native";
import {
  Animated,
  Button,
  Card,
  EmptyState,
  IconBubble,
  LoadProblem,
  ScreenHeader,
  ScreenScroll,
  Text,
} from "@/components/ui";
import { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useWallet } from "@/features/wallet/hooks/useWallet";
import type {
  WalletTransaction,
  WalletTxnReason,
} from "@/features/wallet/services/walletApi";

// ── Helpers ───────────────────────────────────────────────────────────────────

const REASON_LABEL: Record<WalletTxnReason, string> = {
  get REFERRAL_REWARD() { return t("Referral reward"); },
  get REFEREE_REWARD() { return t("Welcome reward"); },
  get CHECKOUT_SPEND() { return t("Delivery payment"); },
  get CHECKOUT_REFUND() { return t("Delivery refund"); },
};

const REASON_ICON: Record<WalletTxnReason, keyof typeof MaterialIcons.glyphMap> = {
  REFERRAL_REWARD: "card-giftcard",
  REFEREE_REWARD: "redeem",
  CHECKOUT_SPEND: "local-shipping",
  CHECKOUT_REFUND: "undo",
};

function reasonLabel(reason: WalletTxnReason): string {
  return REASON_LABEL[reason] ?? t("Transaction");
}

function reasonIcon(reason: WalletTxnReason): keyof typeof MaterialIcons.glyphMap {
  return REASON_ICON[reason] ?? "swap-horiz";
}

function relativeDate(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t("just now");
  if (mins < 60) return t("{n}m ago", { n: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t("{n}h ago", { n: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 7) return t("{n}d ago", { n: days });
  return new Date(dateStr).toLocaleDateString(localeTag());
}

function formatAmount(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  return `${amount.toFixed(2)} ${code}`;
}

// Trigger load-more a little before the very bottom for a smoother feel.
const END_THRESHOLD = 120;

// ── Component ─────────────────────────────────────────────────────────────────

export function WalletScreen() {
  const router = useRouter();
  const {
    balance,
    currency,
    transactions,
    loading,
    loadingMore,
    error,
    moreError,
    refetch,
    loadMore,
    hasMore,
  } = useWallet();
  const isKnown = balance !== null;

  // What was spent or came back since this screen was open last.
  const hasOpened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpened.current) void refetch();
      hasOpened.current = true;
    }, [refetch]),
  );

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (contentOffset.y + layoutMeasurement.height);
    if (distanceFromBottom <= END_THRESHOLD && !moreError) void loadMore();
  };

  return (
    <View style={s.root}>
      <ScreenHeader title={t("Wallet")} onBack={() => router.back()} />

      <ScreenScroll
        testID="wallet-scroll"
        scrollEventThrottle={16}
        onScroll={handleScroll}
      >
        {/* ── Balance panel ── */}
        <Animated.View entering={FadeInDown.duration(400)} style={s.balanceCard}>
          <View pointerEvents="none" style={s.circleTop} />
          <View pointerEvents="none" style={s.circleBottom} />
          <View style={s.balanceTop}>
            <View style={s.walletIcon}>
              <View style={s.walletIconFill} />
              <Ionicons name="wallet-outline" size={22} color={colors.white} />
            </View>
            <Text accessibilityRole="header" style={s.balanceLabel}>
              {t("Available credits")}
            </Text>
          </View>
          <View style={s.balanceRow}>
            <Text
              style={s.balanceValue}
              accessibilityLabel={balance === null ? t("Not known") : undefined}
            >
              {balance === null ? "—" : balance.toFixed(2)}
            </Text>
            {balance === null ? null : (
              <Text style={s.balanceCurrency}>{currency.toUpperCase()}</Text>
            )}
          </View>
          <View style={s.balanceHintRow}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={colors.text.onPrimaryMuted}
            />
            <Text style={s.balanceHint}>
              {t("Taken off your next delivery. You can also keep them when you order.")}
            </Text>
          </View>
        </Animated.View>

        {/* ── Ledger ── */}
        <Card style={s.ledgerCard}>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            {t("Transactions")}
          </Text>

          {error ? (
            <LoadProblem
              what={t("your wallet")}
              reason={error}
              isStale={isKnown}
              onRetry={refetch}
              style={isKnown ? s.stale : s.emptyState}
            />
          ) : null}
          {loading && !isKnown ? (
            <View style={s.centered}>
              <ActivityIndicator color={colors.primary.DEFAULT} />
            </View>
          ) : !isKnown ? null : transactions.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(400)}>
              <EmptyState
                icon={({ color, size }) => (
                  <MaterialIcons name="receipt-long" color={color} size={size} />
                )}
                title={t("No transactions yet")}
                message={t("Your credit activity will appear here")}
                style={s.emptyState}
              />
            </Animated.View>
          ) : (
            <View>
              {transactions.map((txn, index) => (
                <Animated.View
                  key={txn.id}
                  entering={FadeInRight.delay(Math.min(index, 8) * 60).duration(400)}
                >
                  <TransactionRow txn={txn} currency={currency} first={index === 0} />
                </Animated.View>
              ))}

              {loadingMore && (
                <View style={s.footerLoader}>
                  <ActivityIndicator color={colors.primary.DEFAULT} />
                </View>
              )}
              {moreError ? (
                <Button
                  label={t("Load more")}
                  variant="secondary"
                  size="md"
                  icon="refresh"
                  onPress={loadMore}
                  style={s.footerLoader}
                />
              ) : null}
            </View>
          )}
        </Card>

        {isKnown && transactions.length > 0 && !hasMore && (
          <Text style={s.endNote}>{t("That’s everything")}</Text>
        )}
      </ScreenScroll>
    </View>
  );
}

// ── TransactionRow ──────────────────────────────────────────────────────────────

function TransactionRow({
  txn,
  currency,
  first,
}: {
  txn: WalletTransaction;
  currency: string;
  first: boolean;
}) {
  const isCredit = txn.type === "CREDIT";
  const sign = isCredit ? "+" : "−";
  const amountColor = isCredit ? colors.primary.dark : colors.text.primary;
  const iconColor = isCredit ? colors.primary.dark : colors.text.primary;

  return (
    <View style={[s.row, !first && s.rowDivider]}>
      <IconBubble
        icon={() => (
          <MaterialIcons name={reasonIcon(txn.reason)} size={20} color={iconColor} />
        )}
        size={40}
        iconSize={20}
        tone={isCredit ? "mint" : "neutral"}
      />
      <View style={s.rowBody}>
        <Text style={s.rowLabel} numberOfLines={1}>
          {reasonLabel(txn.reason)}
        </Text>
        <Text style={s.rowDate}>{relativeDate(txn.createdAt)}</Text>
      </View>
      <View style={s.rowAmounts}>
        <Text style={[s.rowAmount, { color: amountColor }]}>
          {sign}
          {formatAmount(txn.amount, currency)}
        </Text>
        <Text style={s.rowBalance}>
          {t("Bal {amount}", { amount: formatAmount(txn.balanceAfter, currency) })}
        </Text>
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Balance panel
  balanceCard: {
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
  balanceTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  walletIconFill: {
    ...StyleSheet.absoluteFill as object,
    backgroundColor: colors.white,
    opacity: 0.16,
  },
  balanceLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    color: colors.text.onPrimaryMuted,
  },
  balanceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    marginTop: 14,
  },
  balanceValue: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: "800",
    color: colors.white,
  },
  balanceCurrency: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.onPrimaryMuted,
    marginBottom: 8,
  },
  balanceHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  balanceHint: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.onPrimaryMuted,
  },
  // Ledger
  ledgerCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingBottom: 6,
  },
  sectionTitle: {
    ...textStyles.h2,
    marginBottom: 4,
  },
  centered: {
    paddingVertical: spacing.xxxl,
    alignItems: "center",
  },
  stale: {
    marginTop: 12,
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
  rowBody: {
    flex: 1,
    minWidth: 0,
  },
  rowLabel: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    color: colors.text.primary,
  },
  rowDate: textStyles.small,
  rowAmounts: {
    alignItems: "flex-end",
  },
  rowAmount: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  rowBalance: textStyles.caption,
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: "center",
  },
  endNote: {
    ...textStyles.small,
    textAlign: "center",
    marginTop: spacing.lg,
  },
});
