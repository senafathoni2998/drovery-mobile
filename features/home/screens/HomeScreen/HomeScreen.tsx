import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { localeTag, t } from "@/i18n";
import { statusMeta } from "@/services/deliveryStatus";
import { useInView } from "@/hooks/useInView";
import { EmailVerificationBanner } from "@/features/auth/components/EmailVerificationBanner";
import { useActiveDeliveries } from "../../hooks/useActiveDeliveries";
import { useRecentDeliveries } from "../../hooks/useRecentDeliveries";
import { useUpcomingDeliveries } from "../../hooks/useUpcomingDeliveries";
import { LoadProblem } from "@/components/ui";
import { commonStyles } from "@/styles/common";
import { ActiveDeliveries } from "./components/ActiveDeliveries";
import { CurrentDelivery } from "./components/CurrentDelivery";
import { HeaderSection } from "./components/HeaderSection";
import { QuickActions } from "./components/QuickActions";
import { RecentDeliveries } from "./components/RecentDeliveries";
import { UpcomingDeliveries } from "./components/UpcomingDeliveries";
import type { Delivery, QuickAction, RecentItem } from "./HomeScreen.types";
import { deliveryTime } from "@/features/delivery/utils/deliveryTime";

// ==================== DATA ====================
const quickActions: QuickAction[] = [
  { key: "new", get label() { return t("New delivery"); }, icon: "add" },
  { key: "workflow", get label() { return t("Load or unload"); }, icon: "swap-vertical" },
  { key: "track", get label() { return t("Track package"); }, icon: "locate-outline" },
  { key: "price", get label() { return t("Price estimate"); }, icon: "pricetag-outline" },
];

/** How often Home looks whether a drone has arrived, for as long as it is in view. */
const REFRESH_MS = 10_000;

// ==================== COMPONENT ====================
export function HomeScreen() {
  const { user } = useAuth();
  const userName = user?.name ?? t("User");
  const active = useActiveDeliveries();
  const upcoming = useUpcomingDeliveries();
  const recent = useRecentDeliveries();
  const { data: activeData, refetch: refetchActive } = active;
  const { refetch: refetchUpcoming } = upcoming;
  const { refetch: refetchRecent } = recent;

  const refresh = useCallback(() => {
    void refetchActive();
    void refetchUpcoming();
    void refetchRecent();
  }, [refetchActive, refetchUpcoming, refetchRecent]);

  // They load when the screen opens, and again each time it comes back into view.
  const inView = useInView();
  const wasInView = useRef(inView);
  useEffect(() => {
    if (inView && !wasInView.current) refresh();
    wasInView.current = inView;
  }, [inView, refresh]);
  const problem = active.error ?? upcoming.error ?? recent.error;

  const hasActive = activeData.length > 0;
  useEffect(() => {
    if (!inView || !hasActive) return;
    const timer = setInterval(refetchActive, REFRESH_MS);
    return () => clearInterval(timer);
  }, [inView, hasActive, refetchActive]);

  // The panel is for the first one. A drone that waits for its code comes before the others.
  const isWaiting = (d: { status: string }) => d.status === "AWAITING_HANDOFF";
  const inOrder = [...activeData.filter(isWaiting), ...activeData.filter((d) => !isWaiting(d))];

  const activeDeliveries: Delivery[] = inOrder.map((d) => {
    const meta = statusMeta(d.status);
    return {
      id: d.trackingId,
      deliveryId: d.id,
      title: d.packages,
      status: d.status,
      exception: meta.exception,
      progress: meta.progressPct,
      when: deliveryTime(d),
      receiver: d.receiver,
      fromAddress: d.fromAddress,
      toAddress: d.toAddress,
    };
  });

  const upcomingDeliveries: RecentItem[] = upcoming.data.map((d) => ({
    id: d.trackingId,
    deliveryId: d.id,
    title: d.packages,
    sub: t("{when}, to {receiver}", { when: deliveryTime(d)?.text ?? t("Planned"), receiver: d.receiver }),
  }));

  const recentDeliveries: RecentItem[] = recent.data.map((d) => ({
    id: d.trackingId,
    deliveryId: d.id,
    title: d.packages,
    sub: t("Delivered {date}", { date: new Date(d.updatedAt).toLocaleDateString(localeTag()) }),
  }));

  // Hardware back on the root tab: press twice to leave the app.
  //
  // Scoped with useFocusEffect, NOT useEffect. Tab screens never unmount in Expo
  // Router, so a mount-scoped handler stays registered for the whole session and
  // swallows Back on every other screen too — which is how Back came to quit the
  // app from anywhere, including mid-form.
  const backPressedOnce = React.useRef(false);
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (backPressedOnce.current) {
            BackHandler.exitApp();
            return true;
          }
          backPressedOnce.current = true;
          ToastAndroid.show(t("Press back again to exit"), ToastAndroid.SHORT);
          setTimeout(() => {
            backPressedOnce.current = false;
          }, 2000);
          return true;
        },
      );
      return () => subscription.remove();
    }, []),
  );

  return (
    // The greeting panel adds the top inset; the tab bar owns the bottom one.
    <View style={commonStyles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <HeaderSection userName={userName} activeCount={active.total} />
        <EmailVerificationBanner />
        {problem ? (
          <LoadProblem
            what={t("your deliveries")}
            reason={problem}
            isStale={active.isKnown}
            onRetry={refresh}
            style={active.isKnown ? styles.stale : styles.problem}
          />
        ) : null}
        {activeDeliveries.length > 0 && <CurrentDelivery delivery={activeDeliveries[0]} />}
        <QuickActions actions={quickActions} />
        {/* The first active delivery has the panel above; the list holds the others. */}
        {activeDeliveries.length > 1 && <ActiveDeliveries deliveries={activeDeliveries.slice(1)} />}
        <UpcomingDeliveries items={upcomingDeliveries} total={upcoming.total} />
        <RecentDeliveries items={recentDeliveries} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 20,
  },
  stale: {
    marginTop: 12,
    marginHorizontal: 16,
  },
  problem: {
    paddingTop: 24,
  },
});
