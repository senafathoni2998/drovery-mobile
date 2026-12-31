import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect, useCallback } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { FadeIn, FadeInDown } from "react-native-reanimated";
import { Animated, EmptyState, ScreenHeader } from "@/components/ui";
import { commonStyles, colors } from "@/styles/common";
import { failureReasonMessage, statusMeta } from "@/services/deliveryStatus";
import { useDeliveries } from "../../hooks/useDeliveries";
import { DeliveryCard } from "./components/DeliveryCard";
import { OrdersHeader } from "./components/OrdersHeader";
import { Tabs } from "./components/Tabs";
import { formatWireTime } from "@/features/delivery/utils/pickupDateTime";
import {
  TABS,
  type DeliveryItem,
  type DeliveryStatus,
  type SortOption,
} from "./OrdersScreen.types";

// ==================== MAIN COMPONENT ====================
export function OrdersScreen() {
  const params = useLocalSearchParams<{ tab?: DeliveryStatus }>();

  // State
  const [activeTab, setActiveTab] = useState<DeliveryStatus>("current");

  // Set active tab from URL param (validate against TABS so the allowlist can't
  // drift out of sync when a tab is added/removed).
  useEffect(() => {
    if (params.tab && TABS.some((t) => t.key === params.tab)) {
      setActiveTab(params.tab);
    }
  }, [params.tab]);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [sortVisible, setSortVisible] = useState(false);

  const { items, loading, refetch } = useDeliveries({
    status: activeTab,
    q: query || undefined,
    sort: sortBy,
  });

  // Reload data when tab gets focus
  useFocusEffect(useCallback(() => { refetch(); }, [refetch]));

  const filteredItems: DeliveryItem[] = items.map((d) => {
    const meta = statusMeta(d.status);
    return {
      id: d.trackingId,
      deliveryId: d.id,
      title: d.packages,
      // The chip reflects the REAL delivery status, not the selected tab — so a
      // failed/returned row reads "Delivery Failed"/"Returned to Base", not the
      // tab's "Completed".
      status: d.status,
      failureReason: d.failureReason,
      subtitle: meta.terminal
        ? d.status === "DELIVERED"
          ? `Delivered ${new Date(d.updatedAt).toLocaleDateString()}`
          : (failureReasonMessage(d.failureReason) ?? meta.label)
        : d.status === "SCHEDULED"
          ? // A scheduled delivery hasn't started — show the pickup window, not an ETA.
            `Scheduled: ${new Date(d.pickupDate).toLocaleDateString()}${d.pickupTime ? `, ${formatWireTime(d.pickupTime)}` : ""}`
          : `ETA: ${d.pickupTime ? formatWireTime(d.pickupTime) : "Pending"}`,
    };
  });

  // Handlers
  const handleSortSelect = (option: string) => {
    setSortBy(option as SortOption);
    setSortVisible(false);
  };

  return (
    <View style={commonStyles.container}>
      {/* White header: title, search, sort and status tabs. ScreenHeader owns the top inset.
          Raised above the list so the sort menu can overlap it. */}
      <Animated.View entering={FadeIn.duration(500).springify()} style={styles.header}>
        <ScreenHeader title="Delivery" hideBack />
        <View style={styles.controls}>
          <OrdersHeader
            query={query}
            sortBy={sortBy}
            sortVisible={sortVisible}
            onQueryChange={setQuery}
            onToggleSort={() => setSortVisible(!sortVisible)}
            onSelectSort={handleSortSelect}
          />
          <Tabs tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />
        </View>
      </Animated.View>

      {/* List. The tab bar owns the bottom inset. */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          entering={FadeInDown.delay(200).duration(500).springify()}
          style={styles.listContainer}
        >
          {loading ? (
            <ActivityIndicator
              size="large"
              color={colors.primary.DEFAULT}
              accessibilityLabel="Loading deliveries"
              style={styles.spinner}
            />
          ) : filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <DeliveryCard key={item.id} item={item} />
            ))
          ) : (
            <EmptyState
              icon="cube-outline"
              title="No deliveries found"
              message="Try another status or a different search."
            />
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    zIndex: 10,
    backgroundColor: colors.white,
  },
  controls: {
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  listContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    gap: 12,
  },
  spinner: {
    marginTop: 40,
  },
});
