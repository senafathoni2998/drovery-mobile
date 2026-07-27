import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback } from "react";
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/contexts/AuthContext";
import { statusMeta } from "@/services/deliveryStatus";
import { EmailVerificationBanner } from "@/features/auth/components/EmailVerificationBanner";
import { useActiveDeliveries } from "../../hooks/useActiveDeliveries";
import { useRecentDeliveries } from "../../hooks/useRecentDeliveries";
import { commonStyles, spacing } from "../../../../styles/common";
import { ActiveDeliveries } from "./components/ActiveDeliveries";
import { HeaderSection } from "./components/HeaderSection";
import { QuickActions } from "./components/QuickActions";
import { RecentDeliveries } from "./components/RecentDeliveries";
import type { Delivery, QuickAction, RecentItem } from "./HomeScreen.types";
import { formatWireTime } from "@/features/delivery/utils/pickupDateTime";

// ==================== DATA ====================
const quickActions: QuickAction[] = [
  { label: "New Delivery", icon: "add-circle", tone: ["#14B8A6", "#06B6D4"] },
  { label: "Load/Unload", icon: "inventory", tone: ["#6366F1", "#0EA5E9"] },
  {
    label: "Track Package",
    icon: "local-shipping",
    tone: ["#10B981", "#84CC16"],
  },
  { label: "Price Estimate", icon: "payments", tone: ["#F59E0B", "#F97316"] },
] as const;

// ==================== COMPONENT ====================
export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const userName = user?.name ?? "User";
  const { data: activeData, refetch: refetchActive } = useActiveDeliveries();
  const { data: recentData, refetch: refetchRecent } = useRecentDeliveries();

  // Reload data every time this tab gets focus
  useFocusEffect(useCallback(() => {
    refetchActive();
    refetchRecent();
  }, [refetchActive, refetchRecent]));

  const activeDeliveries: Delivery[] = activeData.map((d) => {
    const meta = statusMeta(d.status);
    return {
      id: d.trackingId,
      deliveryId: d.id,
      title: d.packages,
      status: meta.label,
      statusColor: meta.color,
      statusBg: meta.bg,
      exception: meta.exception,
      progress: meta.progressPct,
      eta: d.pickupTime ? formatWireTime(d.pickupTime) : "Pending",
    };
  });

  const recentDeliveries: RecentItem[] = recentData.map((d) => ({
    id: d.trackingId,
    deliveryId: d.id,
    title: d.packages,
    sub: `Delivered ${new Date(d.updatedAt).toLocaleDateString()}`,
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
          ToastAndroid.show("Press back again to exit", ToastAndroid.SHORT);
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
    <View style={[commonStyles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <HeaderSection userName={userName} />
        <EmailVerificationBanner />
        <QuickActions actions={quickActions} />
        <ActiveDeliveries deliveries={activeDeliveries} />
        {/* <PromoCard code="FLYFAST" description="Free delivery for your next order" /> */}
        <RecentDeliveries items={recentDeliveries} />
        {/* <MapCard /> */}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.lg,
  },
});
