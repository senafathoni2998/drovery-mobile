import { MaterialIcons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Chip,
  DroneIcon,
  HeaderIconButton,
  InfoCell,
  Text,
  StatusChip,
} from "@/components/ui";
import MapView, {
  AnimatedRegion,
  Marker,
  MarkerAnimated,
  Polyline,
  PROVIDER_DEFAULT,
} from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  colors,
  commonStyles,
  floatingShadow,
  palette,
  radius,
  textStyles,
} from "@/styles/common";
import { statusMeta } from "@/services/deliveryStatus";
import { useDeliveryTracking } from "../../hooks/useDeliveryTracking";
import { RouteBlock } from "../../components/RouteBlock";
import { formatWireTime } from "../../utils/pickupDateTime";

/** 6.9173° S, 107.6090° E */
function formatPosition(lat: number, lng: number): string {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
}

/**
 * The backend sends the arrival as an ISO timestamp; the panel only has room for the
 * time of day, as on the detail screen. The pickup time fallback is a 24-hour "HH:MM"
 * and is shown the way Home and Orders show it. Anything else (a dash) is shown as is.
 */
function arrivalText(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return formatWireTime(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Map padding under the route before the panel has been measured. */
const DEFAULT_PANEL_PADDING = 280;
/** Air between the panel's top edge and the lowest point of the route. */
const PANEL_GAP = 24;

// ==================== MAIN COMPONENT ====================
export function TrackOnMapScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { data: apiDelivery, loading } = useDeliveryTracking(params.id);
  const mapRef = useRef<MapView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [, setMapReady] = useState(false);
  // The panel's measured height; a ref so the delayed fit on map ready sees the latest.
  const panelHeight = useRef<number | null>(null);

  // Use real coordinates from API if available, fallback to defaults
  const PICKUP_COORD = {
    latitude: apiDelivery?.fromLat ?? -6.903,
    longitude: apiDelivery?.fromLng ?? 107.615,
  };
  const DROPOFF_COORD = {
    latitude: apiDelivery?.toLat ?? -6.922,
    longitude: apiDelivery?.toLng ?? 107.607,
  };

  const tracking = apiDelivery?.tracking;
  const DRONE_COORD = tracking?.droneLat && tracking?.droneLng
    ? { latitude: tracking.droneLat, longitude: tracking.droneLng }
    : { latitude: (PICKUP_COORD.latitude + DROPOFF_COORD.latitude) / 2, longitude: (PICKUP_COORD.longitude + DROPOFF_COORD.longitude) / 2 };

  // Animated drone position — glides smoothly to each polled location so the
  // drone visibly "flies" between updates instead of teleporting.
  const droneRegion = useRef(
    new AnimatedRegion({
      latitude: DRONE_COORD.latitude,
      longitude: DRONE_COORD.longitude,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;

  useEffect(() => {
    if (tracking?.droneLat != null && tracking?.droneLng != null) {
      droneRegion
        .timing({
          // react-native-maps' AnimatedRegion.timing accepts lat/lng directly;
          // the typings incorrectly require `toValue`, so cast the config.
          latitude: tracking.droneLat,
          longitude: tracking.droneLng,
          latitudeDelta: 0,
          longitudeDelta: 0,
          duration: 3500,
          useNativeDriver: false,
        } as any)
        .start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracking?.droneLat, tracking?.droneLng]);

  const meta = statusMeta(apiDelivery?.status);
  // "Live" = not settled. RETURNING is non-terminal (drone still flying the
  // package home → keep the map live); DELIVERY_FAILED / RETURNED_TO_BASE are
  // terminal → no LIVE badge, no pulsing drone, no ETA.
  const isLive = !!apiDelivery && !meta.terminal;

  const DELIVERY_INFO = {
    id: apiDelivery?.trackingId ?? "",
    status: apiDelivery ? meta.label : "Loading",
    from: apiDelivery?.fromAddress ?? "",
    to: apiDelivery?.toAddress ?? "",
    eta: !apiDelivery || meta.terminal ? "—" : arrivalText(tracking?.eta ?? apiDelivery.pickupTime ?? ""),
    droneStatus: tracking?.droneStatus ?? (apiDelivery ? meta.label : ""),
  };

  const initialRegion = {
    latitude: (PICKUP_COORD.latitude + DROPOFF_COORD.latitude) / 2,
    longitude: (PICKUP_COORD.longitude + DROPOFF_COORD.longitude) / 2,
    latitudeDelta: 0.035,
    longitudeDelta: 0.035,
  };

  // Pulse animation for the drone marker — only while the delivery is live. A
  // settled (failed/returned/delivered/canceled) flight shouldn't keep pulsing.
  useEffect(() => {
    if (!isLive) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.4,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim, isLive]);

  const handleFitRoute = () => {
    mapRef.current?.fitToCoordinates([PICKUP_COORD, DROPOFF_COORD], {
      edgePadding: {
        top: 120,
        right: 40,
        bottom: panelHeight.current == null ? DEFAULT_PANEL_PADDING : panelHeight.current + PANEL_GAP,
        left: 40,
      },
      animated: true,
    });
  };

  const dronePosition =
    tracking?.droneLat != null && tracking?.droneLng != null
      ? formatPosition(tracking.droneLat, tracking.droneLng)
      : null;

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={initialRegion}
        onMapReady={() => {
          setMapReady(true);
          setTimeout(handleFitRoute, 300);
        }}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Route: solid up to the drone, dotted from the drone to the drop-off */}
        <Polyline
          coordinates={[PICKUP_COORD, DRONE_COORD]}
          strokeColor={palette.greenGraphic}
          strokeWidth={5}
          lineCap="round"
        />
        <Polyline
          coordinates={[DRONE_COORD, DROPOFF_COORD]}
          strokeColor={palette.greenGraphic}
          strokeWidth={5}
          lineCap="round"
          lineDashPattern={[1, 10]}
        />

        {/* Pickup marker */}
        <Marker
          coordinate={PICKUP_COORD}
          title="Pickup"
          description={DELIVERY_INFO.from}
        >
          <View style={styles.pickupMarker} />
        </Marker>

        {/* Drop-off marker */}
        <Marker
          coordinate={DROPOFF_COORD}
          title="Drop-off"
          description={DELIVERY_INFO.to}
        >
          <MaterialIcons name="location-on" size={40} color={palette.orange} />
        </Marker>

        {/* Drone marker — animates between live positions */}
        {/* react-native-maps documents passing an AnimatedRegion here, but its
            typings (with RN 0.83's Animated types) expect a plain LatLng. */}
        <MarkerAnimated coordinate={droneRegion as any} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={styles.droneMarkerWrapper}>
            <Animated.View
              style={[styles.dronePulse, { transform: [{ scale: pulseAnim }] }]}
            />
            <View style={styles.droneMarker}>
              <DroneIcon size={20} color={palette.white} />
            </View>
          </View>
        </MarkerAnimated>
      </MapView>

      {/* Buttons floating over the map */}
      <View style={[styles.topBar, { top: insets.top + 16 }]}>
        <View style={styles.roundButton}>
          <HeaderIconButton
            icon="arrow-back"
            label="Go back"
            color={palette.ink}
            onPress={() => router.back()}
          />
        </View>
        <View style={styles.titlePill}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            Track on map
          </Text>
        </View>
        <View style={[styles.roundButton, styles.recenter]}>
          <HeaderIconButton
            icon="locate-outline"
            label="Recenter map"
            color={palette.ink}
            onPress={handleFitRoute}
          />
        </View>
      </View>

      {/* Bottom info panel */}
      <View
        testID="track-map-panel"
        style={[styles.panel, { paddingBottom: insets.bottom + 20 }]}
        onLayout={(event) => {
          panelHeight.current = event.nativeEvent.layout.height;
        }}
      >
        <View style={commonStyles.sheetHandle} />

        {/* Status, live flag and tracking id */}
        <View style={styles.statusRow}>
          {apiDelivery ? (
            <StatusChip status={apiDelivery.status} />
          ) : (
            <Chip label={DELIVERY_INFO.status} />
          )}
          {isLive ? (
            <View style={styles.livePill}>
              <Text style={styles.liveText}>Live</Text>
            </View>
          ) : null}
          <Text style={styles.idText}>ID {DELIVERY_INFO.id}</Text>
        </View>

        {/* Arrival and receiver */}
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Arrives by</Text>
            <Text style={styles.arrival}>{DELIVERY_INFO.eta}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>Receiver</Text>
            <Text style={styles.receiver}>{apiDelivery?.receiver ?? ""}</Text>
          </View>
        </View>

        {/* Route */}
        <RouteBlock
          style={styles.route}
          from={DELIVERY_INFO.from}
          to={DELIVERY_INFO.to}
          numberOfLines={2}
        />

        {/* Drone readings */}
        <View style={styles.tiles}>
          <InfoCell
            style={dronePosition ? styles.tileStatus : styles.tileAlone}
            label="Drone status"
            value={DELIVERY_INFO.droneStatus}
          />
          {dronePosition ? (
            <InfoCell
              style={styles.tilePosition}
              label="Drone position"
              value={dronePosition}
            />
          ) : null}
        </View>

        <Button
          label="View details"
          style={styles.details}
          onPress={() =>
            router.dismissTo({
              pathname: "/delivery-detail",
              params: { id: params.id },
            })
          }
        />
      </View>
    </View>
  );
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.white,
    ...floatingShadow,
  },
  recenter: {
    marginLeft: "auto",
  },
  titlePill: {
    flexShrink: 1,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
    ...floatingShadow,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: palette.ink,
  },

  pickupMarker: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 5,
    borderColor: palette.greenGraphic,
    backgroundColor: palette.white,
  },
  droneMarkerWrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 56,
  },
  dronePulse: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.greenGraphic,
    opacity: 0.22,
  },
  droneMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: palette.white,
    backgroundColor: palette.green,
    justifyContent: "center",
    alignItems: "center",
  },

  // Bottom panel
  panel: {
    ...commonStyles.sheet,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    ...floatingShadow,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  livePill: {
    minHeight: 28,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: palette.ink,
  },
  liveText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: palette.white,
  },
  idText: {
    ...textStyles.small,
    marginLeft: "auto",
  },
  facts: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  fact: {
    flex: 1,
    minWidth: 0,
  },
  factLabel: textStyles.small,
  arrival: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: palette.ink,
  },
  receiver: {
    fontSize: 16,
    lineHeight: 32,
    fontWeight: "700",
    color: palette.ink,
  },
  route: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: palette.hairline,
  },
  tiles: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  tileStatus: {
    flex: 0.7,
  },
  tileAlone: {
    flex: 1,
  },
  tilePosition: {
    flex: 1.3,
  },
  details: {
    marginTop: 16,
  },
});
