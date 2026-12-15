import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, DottedLine, EmptyState, IconBubble, ScreenHeader, Text, useBottomPadding } from "@/components/ui";
import Animated, { FadeInDown, FadeInRight } from "react-native-reanimated";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import {
  favoriteApi,
  type Favorite,
} from "@/features/favorites/services/favoriteApi";

// ── Component ─────────────────────────────────────────────────────────────────

export function FavoritesScreen() {
  const router = useRouter();
  const bottom = useBottomPadding();
  const { data, loading, error, refetch, remove } = useFavorites();

  // Track which favorite is currently being re-ordered to disable its button.
  const [orderingId, setOrderingId] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    Alert.alert(
      "Remove Favorite",
      "Are you sure you want to remove this saved template?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await remove(id);
            } catch {
              Alert.alert("Error", "Failed to remove favorite");
            }
          },
        },
      ],
    );
  };

  const handleOrderAgain = async (id: string) => {
    if (orderingId) return;
    try {
      setOrderingId(id);
      const delivery = await favoriteApi.orderFromFavorite(id);
      router.push({
        pathname: "/delivery-detail",
        params: { id: delivery.id },
      });
    } catch (err: any) {
      Alert.alert("Error", err?.message ?? "Failed to place the order");
    } finally {
      setOrderingId(null);
    }
  };

  return (
    <View style={s.root}>
      <ScreenHeader title="Favorites" />

      <ScrollView
        testID="favorites-scroll"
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
              title="Couldn't load favorites"
              message={error}
              actionLabel="Try again"
              onAction={refetch}
            />
          </Animated.View>
        ) : data.length === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <EmptyState
              icon="heart-outline"
              title="No favorites yet"
              message="Save a delivery as a template to re-order it in one tap."
            />
          </Animated.View>
        ) : (
          data.map((item, index) => (
            <Animated.View key={item.id} entering={FadeInRight.delay(index * 80).duration(400)}>
              <FavoriteCard
                item={item}
                ordering={orderingId === item.id}
                onOrderAgain={() => handleOrderAgain(item.id)}
                onDelete={() => handleDelete(item.id)}
              />
            </Animated.View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// ── FavoriteCard ──────────────────────────────────────────────────────────────

function FavoriteCard({
  item,
  ordering,
  onOrderAgain,
  onDelete,
}: {
  item: Favorite;
  ordering: boolean;
  onOrderAgain: () => void;
  onDelete: () => void;
}) {
  return (
    <Card style={s.card}>
      <View style={s.cardTop}>
        <IconBubble icon="heart-outline" tone="danger" size={44} iconSize={22} />
        <View style={s.cardBody}>
          <Text style={s.cardLabel} numberOfLines={1}>
            {item.label}
          </Text>
          <Text style={s.cardMeta} numberOfLines={1}>
            {item.receiver} · {item.packages}
          </Text>
        </View>
      </View>

      {/* ── Route summary ── */}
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

      <View style={s.cardActions}>
        <Button
          label="Order again"
          icon="repeat"
          size="sm"
          onPress={onOrderAgain}
          loading={ordering}
          style={s.orderButton}
        />
        <Button
          variant="text"
          size="sm"
          danger
          label="Remove"
          icon="trash-outline"
          onPress={onDelete}
          disabled={ordering}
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
  cardBody: {
    flex: 1,
    minWidth: 0,
  },
  cardLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  cardMeta: textStyles.small,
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
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: 6,
  },
  orderButton: {
    flex: 1,
  },
});
