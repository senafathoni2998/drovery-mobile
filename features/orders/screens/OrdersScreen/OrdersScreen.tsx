import { useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import { FadeIn } from "react-native-reanimated";
import { Animated, Button, EmptyState, LoadProblem, ScreenHeader } from "@/components/ui";
import { localeTag, t } from "@/i18n";
import { commonStyles, colors } from "@/styles/common";
import { failureReasonMessage, statusMeta } from "@/services/deliveryStatus";
import { useDeliveries } from "../../hooks/useDeliveries";
import { DeliveryCard } from "./components/DeliveryCard";
import { OrdersHeader } from "./components/OrdersHeader";
import { Tabs } from "./components/Tabs";
import { deliveryTime } from "@/features/delivery/utils/deliveryTime";
import {
  TABS,
  type DeliveryItem,
  type DeliveryStatus,
  type SortOption,
} from "./OrdersScreen.types";

/** How long to wait after the last letter before searching. */
const TYPING_PAUSE_MS = 300;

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

  // Asks for what was typed, and not with every letter.
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const { items, isKnown, loading, error, refetch, hasMore, loadMore, loadingMore, moreError } =
    useDeliveries({ status: activeTab, q: search || undefined, sort: sortBy });

  // It loads when the screen opens, and again each time it comes back into view.
  const hasOpened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpened.current) void refetch();
      hasOpened.current = true;
      // Only when it comes into view: what is chosen here loads by itself.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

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
          ? t("Delivered {date}", { date: new Date(d.updatedAt).toLocaleDateString(localeTag()) })
          : (failureReasonMessage(d.failureReason) ?? meta.label)
        : deliveryTime(d)?.text,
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
        <ScreenHeader title={t("Delivery")} hideBack />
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
      <FlatList
        testID="orders-list"
        data={filteredItems}
        keyExtractor={(item) => item.deliveryId}
        renderItem={({ item }) => <DeliveryCard item={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={moreError ? undefined : loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          error && isKnown ? (
            <LoadProblem what={t("your deliveries")} reason={error} isStale onRetry={refetch} />
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              size="large"
              color={colors.primary.DEFAULT}
              accessibilityLabel={t("Loading deliveries")}
              style={styles.spinner}
            />
          ) : error && !isKnown ? (
            <LoadProblem what={t("your deliveries")} reason={error} onRetry={refetch} />
          ) : (
            <EmptyState
              icon="cube-outline"
              title={t("No deliveries found")}
              message={t("Try another status or a different search.")}
            />
          )
        }
        ListFooterComponent={
          moreError ? (
            <Button label={t("Load more")} variant="secondary" size="md" icon="refresh" onPress={loadMore} />
          ) : loadingMore || (hasMore && items.length > 0) ? (
            <ActivityIndicator color={colors.primary.DEFAULT} accessibilityLabel={t("Loading more deliveries")} />
          ) : null
        }
      />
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
  list: {
    flexGrow: 1,
    gap: 12,
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  spinner: {
    marginTop: 40,
  },
});
