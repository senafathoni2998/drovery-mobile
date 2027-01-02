import { MaterialIcons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useRef } from "react";
import { StyleSheet, View } from "react-native";
import {
  AppMap,
  Button,
  Chip,
  HeaderIconButton,
  InfoCell,
  LoadProblem,
  StatusChip,
  Text,
} from "@/components/ui";
import {
  Marker,
  Polyline,
  PROVIDER_DEFAULT,
  type LatLng,
  type Region,
  type default as MapView,
} from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "@/i18n";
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
import { deliveryTime } from "../../utils/deliveryTime";
import { SERVICE_REGION } from "../../utils/serviceRegion";
import { DroneMarker } from "./components/DroneMarker";

/** 6.9173° S, 107.6090° E */
function formatPosition(lat: number, lng: number): string {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
}

function coordinate(latitude?: number | null, longitude?: number | null): LatLng | null {
  return latitude == null || longitude == null ? null : { latitude, longitude };
}

/** Both ends of the route in view, until the map is ready to fit them exactly. */
function regionOf(a: LatLng, b: LatLng): Region {
  return {
    latitude: (a.latitude + b.latitude) / 2,
    longitude: (a.longitude + b.longitude) / 2,
    latitudeDelta: Math.max(0.035, Math.abs(a.latitude - b.latitude) * 2),
    longitudeDelta: Math.max(0.035, Math.abs(a.longitude - b.longitude) * 2),
  };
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
  const { data: loaded, error, refetch } = useDeliveryTracking(params.id);
  // Not the one that was open before, while this one is on its way.
  const apiDelivery = loaded && loaded.id === params.id ? loaded : null;
  const mapRef = useRef<MapView>(null);
  // The panel's measured height; a ref so the delayed fit on map ready sees the latest.
  const panelHeight = useRef<number | null>(null);

  const tracking = apiDelivery?.tracking;
  const pickup = coordinate(apiDelivery?.fromLat, apiDelivery?.fromLng);
  const dropoff = coordinate(apiDelivery?.toLat, apiDelivery?.toLng);
  // Only where it said that it is. Halfway between two addresses is a guess, not a drone.
  const drone = coordinate(tracking?.droneLat, tracking?.droneLng);

  const meta = statusMeta(apiDelivery?.status);
  // There is a drone that says where it is, and it is not done. So not for a delivery of next
  // month, and still for a drone that flies the package home.
  const isLive = !!drone && !meta.terminal;

  const DELIVERY_INFO = {
    id: apiDelivery?.trackingId ?? "",
    status: apiDelivery ? meta.label : t("Loading"),
    from: apiDelivery?.fromAddress ?? "",
    to: apiDelivery?.toAddress ?? "",
    when: apiDelivery ? deliveryTime(apiDelivery) : null,
    droneStatus: tracking?.droneStatus ?? (apiDelivery ? meta.label : ""),
  };

  const handleFitRoute = () => {
    if (!pickup || !dropoff) return;
    mapRef.current?.fitToCoordinates([pickup, dropoff], {
      edgePadding: {
        top: 120,
        right: 40,
        bottom: panelHeight.current == null ? DEFAULT_PANEL_PADDING : panelHeight.current + PANEL_GAP,
        left: 40,
      },
      animated: true,
    });
  };

  const dronePosition = drone ? formatPosition(drone.latitude, drone.longitude) : null;

  return (
    <View style={styles.container}>
      {/* The map looks at one place from the start, so it waits for the delivery. It used to open
          on another city. */}
      {apiDelivery ? (
        <AppMap
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_DEFAULT}
          initialRegion={pickup && dropoff ? regionOf(pickup, dropoff) : SERVICE_REGION}
          onMapReady={() => setTimeout(handleFitRoute, 300)}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {/* Route: solid up to the drone, dotted from the drone to the drop-off */}
          {pickup && drone ? (
            <Polyline
              coordinates={[pickup, drone]}
              strokeColor={palette.greenGraphic}
              strokeWidth={5}
              lineCap="round"
            />
          ) : null}
          {pickup && dropoff ? (
            <Polyline
              coordinates={[drone ?? pickup, dropoff]}
              strokeColor={palette.greenGraphic}
              strokeWidth={5}
              lineCap="round"
              lineDashPattern={[1, 10]}
            />
          ) : null}

          {pickup ? (
            <Marker coordinate={pickup} title={t("Pickup")} description={DELIVERY_INFO.from}>
              <View style={styles.pickupMarker} />
            </Marker>
          ) : null}
          {dropoff ? (
            <Marker coordinate={dropoff} title={t("Drop-off")} description={DELIVERY_INFO.to}>
              <MaterialIcons name="location-on" size={40} color={palette.orange} />
            </Marker>
          ) : null}
          {drone ? <DroneMarker position={drone} isLive={isLive} /> : null}
        </AppMap>
      ) : null}

      {/* Buttons floating over the map */}
      <View style={[styles.topBar, { top: insets.top + 16 }]}>
        <View style={styles.roundButton}>
          <HeaderIconButton
            icon="arrow-back"
            label={t("Go back")}
            color={palette.ink}
            onPress={() => router.back()}
          />
        </View>
        <View style={styles.titlePill}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {t("Track on map")}
          </Text>
        </View>
        <View style={[styles.roundButton, styles.recenter]}>
          <HeaderIconButton
            icon="locate-outline"
            label={t("Recenter map")}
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

        {error ? (
          <LoadProblem
            what={t("this delivery")}
            reason={error}
            isStale={!!apiDelivery}
            onRetry={refetch}
            style={apiDelivery ? styles.stale : undefined}
          />
        ) : null}

        {/* Status, live flag and tracking id */}
        <View style={styles.statusRow}>
          {apiDelivery ? (
            <StatusChip status={apiDelivery.status} />
          ) : (
            <Chip label={DELIVERY_INFO.status} />
          )}
          {isLive ? (
            <View style={styles.livePill}>
              <Text style={styles.liveText}>{t("Live")}</Text>
            </View>
          ) : null}
          <Text style={styles.idText}>ID {DELIVERY_INFO.id}</Text>
        </View>

        {/* Arrival and receiver */}
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>{DELIVERY_INFO.when?.label ?? t("Arrives by")}</Text>
            <Text style={styles.arrival}>{DELIVERY_INFO.when?.time ?? "—"}</Text>
          </View>
          <View style={styles.fact}>
            <Text style={styles.factLabel}>{t("Receiver")}</Text>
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
            label={t("Drone status")}
            value={DELIVERY_INFO.droneStatus}
          />
          {dronePosition ? (
            <InfoCell
              style={styles.tilePosition}
              label={t("Drone position")}
              value={dronePosition}
            />
          ) : null}
        </View>

        <Button
          label={apiDelivery?.status === "AWAITING_HANDOFF" ? t("Enter code") : t("View details")}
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
  stale: {
    marginBottom: 12,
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
