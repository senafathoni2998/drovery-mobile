import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { FadeInDown } from "react-native-reanimated";
import {
  Animated,
  Button,
  Card,
  IconBubble,
  InlineError,
  Notice,
  ScreenHeader,
  ScreenScroll,
  StatusChip,
  Text,
  TextField,
} from "@/components/ui";
import { commonStyles, palette, textStyles } from "@/styles/common";
import { useActiveDeliveries } from "@/features/home/hooks/useActiveDeliveries";
import { useTrackDelivery } from "../../hooks/useTrackDelivery";

// ==================== MAIN COMPONENT ====================
export function TrackPackageScreen() {
  const router = useRouter();
  const [trackingId, setTrackingId] = useState("");
  const [notFound, setNotFound] = useState(false);
  const { data: recentDeliveries } = useActiveDeliveries();
  const { track } = useTrackDelivery();

  const RECENT_TRACKS = recentDeliveries.map((d) => ({
    id: d.trackingId,
    dbId: d.id,
    pkg: d.packages,
    from: d.fromAddress,
    to: d.toAddress,
    status: d.status,
  }));

  const handleChangeId = (value: string) => {
    setTrackingId(value.toUpperCase());
    setNotFound(false);
  };

  const handleTrack = async () => {
    if (!trackingId.trim()) return;
    const result = await track(trackingId.trim());
    if (result) {
      router.push({ pathname: "/delivery-detail", params: { id: result.id } });
    } else {
      setNotFound(true);
    }
  };

  const handleRecentTrack = (dbId: string) => {
    router.push({ pathname: "/delivery-detail", params: { id: dbId } });
  };

  const handleScanQR = () => {
    router.push("/qr-scanner");
  };

  return (
    <View style={commonStyles.container}>
      <ScreenHeader title="Track package" />

      <ScreenScroll
        testID="track-package-scroll"
        contentContainerStyle={commonStyles.screenContent}
      >
        {/* Find a delivery */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Card>
            <Text style={styles.intro}>
              Enter your tracking ID to get real-time updates on your delivery.
            </Text>

            <TextField
              containerStyle={styles.field}
              label="Tracking ID"
              placeholder="For example A3F9C1B2"
              value={trackingId}
              // Tracking IDs are 8 hex characters (backend: uuidv4().slice(0,8)
              // .toUpperCase()), so ~98% of them contain a letter. A number-pad
              // cannot type those at all, and the old numeric placeholder taught the
              // wrong format on top of it.
              onChangeText={handleChangeId}
              keyboardType="default"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              returnKeyType="search"
              onSubmitEditing={handleTrack}
              right={
                trackingId.length > 0 ? (
                  <Pressable
                    style={styles.clear}
                    onPress={() => handleChangeId("")}
                    accessibilityRole="button"
                    accessibilityLabel="Clear tracking ID"
                  >
                    <Ionicons name="close" size={20} color={palette.inkMuted} />
                  </Pressable>
                ) : undefined
              }
            />

            {notFound ? (
              <InlineError
                style={styles.notFound}
                message="No delivery found with that tracking ID."
              />
            ) : null}

            <Button
              label="Track package"
              icon="locate-outline"
              onPress={handleTrack}
              style={styles.track}
            />
            <Button
              label="Scan QR"
              variant="secondary"
              size="md"
              icon="qr-code-outline"
              onPress={handleScanQR}
              style={styles.scan}
            />
          </Card>
        </Animated.View>

        {/* Tips */}
        <Animated.View entering={FadeInDown.delay(150).springify()}>
          <Notice icon="information-circle-outline">
            You can find your tracking ID in the delivery confirmation SMS or email.
          </Notice>
        </Animated.View>

        {/* Recent tracks */}
        {RECENT_TRACKS.length > 0 ? (
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Card style={styles.recentCard}>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={textStyles.h2}>
                Recent tracks
              </Text>
              <View style={styles.viewAll}>
                <Text style={styles.viewAllText}>View all</Text>
              </View>
            </View>

            {RECENT_TRACKS.map((item, index) => (
              <Pressable
                key={item.id}
                style={[styles.recentRow, index > 0 ? styles.recentDivider : null]}
                onPress={() => handleRecentTrack(item.dbId)}
                accessibilityRole="button"
              >
                <IconBubble
                  size={40}
                  icon="cube-outline"
                  iconSize={20}
                />
                <View style={styles.recentInfo}>
                  <Text style={styles.recentPkg} numberOfLines={1}>
                    {item.pkg}
                  </Text>
                  <View style={styles.recentRoute}>
                    <View style={styles.fromRing} />
                    <Text style={styles.recentRouteText} numberOfLines={1}>
                      {item.from}
                    </Text>
                  </View>
                  <View style={styles.recentRoute}>
                    <Ionicons name="location-outline" size={14} color={palette.orange} />
                    <Text style={styles.recentRouteText} numberOfLines={1}>
                      {item.to}
                    </Text>
                  </View>
                  <View style={styles.recentMeta}>
                    <StatusChip status={item.status} />
                    <Text style={textStyles.small}>#{item.id}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={palette.inkMuted} />
              </Pressable>
            ))}
          </Card>
        </Animated.View>
        ) : null}
      </ScreenScroll>
    </View>
  );
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  intro: {
    ...textStyles.body,
    color: palette.inkMuted,
  },
  field: {
    marginTop: 14,
  },
  clear: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  notFound: {
    marginTop: 8,
  },
  track: {
    marginTop: 16,
  },
  scan: {
    marginTop: 10,
  },
  recentCard: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  // "View all" has never had a handler; it keeps the 44 dp row of the design but
  // is not announced as a button.
  viewAll: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "700",
    color: palette.greenDark,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  recentDivider: {
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  recentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  recentPkg: textStyles.bodyStrong,
  recentRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fromRing: {
    width: 10,
    height: 10,
    marginHorizontal: 2,
    borderRadius: 5,
    borderWidth: 2.5,
    borderColor: palette.greenGraphic,
  },
  recentRouteText: {
    ...textStyles.small,
    flex: 1,
  },
  recentMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
});
