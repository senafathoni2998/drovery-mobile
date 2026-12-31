import { floatingShadow, palette, radius, textStyles } from "@/styles/common";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { BottomBar, Button, Card, Chip, DetailRow, HeaderIconButton, Notice, Text } from "@/components/ui";
import MapView, { Marker, Polyline } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { deliveryApi } from "../../services/deliveryApi";
import { saveHandoffCode } from "../../services/handoffCodeStore";
import { pricingApi } from "../../services/pricingApi";
import { RouteBlock } from "@/features/delivery/components/RouteBlock";
import { PromoCodeInput } from "@/features/promo/components/PromoCodeInput";
import type { PromoPreview } from "@/features/promo/services/promoApi";

// ==================== HELPERS ====================

import {
  geocodeAddress,
  PACKAGE_LABELS,
  type Coord,
} from "./helpers";
import {
  formatWireDate,
  formatWireTime,
} from "@/features/delivery/utils/pickupDateTime";
import { routeProblem, type RouteProblem } from "@/features/delivery/utils/routeProblem";
import { parseWeight } from "@/features/delivery/utils/weight";
import { formatCurrency } from "@/utils/currency";

// ==================== MAIN SCREEN ====================

export function ConfirmationDeliveryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const mapHeight = insets.top + 236;
  const orderId = useMemo(
    () => `DRV-${Math.floor(Math.random() * 90000) + 10000}`,
    [],
  );

  const params = useLocalSearchParams<{
    from: string;
    to: string;
    receiver: string;
    packages: string;
    packageSize: string;
    packageWeight: string;
    pickupDate: string;
    pickupTime: string;
    packageTypes: string;
  }>();

  const weight = parseWeight(params.packageWeight ?? "");

  const [fromCoord, setFromCoord] = useState<Coord | null>(null);
  const [toCoord, setToCoord] = useState<Coord | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Refs so fitMap can always read the latest values regardless of closure timing
  const fromCoordRef = useRef<Coord | null>(null);
  const toCoordRef = useRef<Coord | null>(null);
  const mapReadyRef = useRef(false);

  // No client-side seed: the price shown before payment must be the server's, and a
  // guess rendered while the real quote loads is exactly how the old screen came to
  // display $16 for an order the backend charged $31 for.
  const [price, setPrice] = useState<number | null>(null);
  const [priceError, setPriceError] = useState(false);
  const [priceLoading, setPriceLoading] = useState(true);
  const [problem, setProblem] = useState<RouteProblem | null>(null);
  // An applied promo preview (advisory); the backend re-validates at create().
  const [promo, setPromo] = useState<PromoPreview | null>(null);

  // Quote from the server. Re-runs once geocoding resolves, because the DISTANCE
  // FEE — the largest component of the total — is only included when the estimate
  // is given coordinates. Sending just size/weight/type (what this used to do)
  // silently omits it.
  useEffect(() => {
    const types: string[] = JSON.parse(params.packageTypes ?? "[]");
    if (!params.packageSize || !types.length) return;

    let cancelled = false;
    setPriceError(false);
    setPriceLoading(true);
    pricingApi
      .estimate({
        packageSize: params.packageSize,
        packageWeight: weight ?? 0,
        packageTypes: types,
        fromAddress: params.from ?? undefined,
        toAddress: params.to ?? undefined,
        fromLat: fromCoord?.latitude,
        fromLng: fromCoord?.longitude,
        toLat: toCoord?.latitude,
        toLng: toCoord?.longitude,
      })
      .then((res) => {
        if (cancelled) return;
        setPriceLoading(false);

        // A route the server will not fly still comes with a total. Showing it would offer
        // something that create() is going to refuse.
        const refusal = routeProblem(res);
        setProblem(refusal);
        if (refusal && !refusal.temporary) {
          setPrice(null);
          return;
        }

        // A quote with no distance is an INCOMPLETE quote, not a cheap one. It means
        // neither side could resolve the route, and create() will reject it with
        // UNRESOLVED_LOCATION anyway — so showing it as the final Total would promise
        // a number that is missing the largest component and cannot be honoured.
        if (!res.distanceKm) {
          setPriceError(true);
          return;
        }

        // A fresh quote invalidates any promo previewed against the previous total.
        setPrice((prev) => {
          if (prev !== null && prev !== res.total) setPromo(null);
          return res.total;
        });
      })
      .catch(() => {
        // Surfaced, not swallowed. A stale or absent price on the screen where the
        // user commits money is worse than telling them it failed.
        if (cancelled) return;
        setPriceLoading(false);
        setPriceError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fromCoord, toCoord]);
  const packageTypes: string[] = JSON.parse(params.packageTypes ?? "[]");

  const fitMap = () => {
    const from = fromCoordRef.current;
    const to = toCoordRef.current;
    if (!mapReadyRef.current || !from || !to) return;
    mapRef.current?.fitToCoordinates([from, to], {
      edgePadding: { top: insets.top + 16, right: 60, bottom: 60, left: 60 },
      animated: true,
    });
  };

  const handleMapReady = () => {
    mapReadyRef.current = true;
    fitMap();
  };

  useEffect(() => {
    (async () => {
      const [from, to] = await Promise.all([
        geocodeAddress(params.from ?? ""),
        geocodeAddress(params.to ?? ""),
      ]);
      fromCoordRef.current = from;
      toCoordRef.current = to;
      setFromCoord(from);
      setToCoord(to);
      fitMap();
    })();
  }, []);

  const unavailable = !!problem && !problem.temporary;

  // Never let the user commit against a price we could not fetch — that is how the
  // screen used to promise one number and charge another.
  const canConfirm =
    !confirming && price != null && !priceError && !priceLoading && !problem;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setConfirming(true);
    try {
      const packageTypes: string[] = JSON.parse(params.packageTypes ?? "[]");
      const delivery = await deliveryApi.create({
        fromAddress: params.from ?? "",
        toAddress: params.to ?? "",
        receiver: params.receiver ?? "",
        packages: params.packages ?? "",
        packageSize: params.packageSize ?? "",
        packageWeight: weight ?? 0,
        packageTypes,
        pickupDate: params.pickupDate ?? "",
        pickupTime: params.pickupTime ?? "",
        fromLat: fromCoord?.latitude,
        fromLng: fromCoord?.longitude,
        toLat: toCoord?.latitude,
        toLng: toCoord?.longitude,
        // Only send a code the preview accepted; the backend re-validates + applies it.
        promoCode: promo?.valid && promo.code ? promo.code : undefined,
      });
      // Persist the one-time handoff code so the user can re-read it at drop-off
      // (it's never returned again). Best-effort — never block the success nav.
      // Guard the write: only a non-empty code is worth storing (and writing an
      // empty string would mask the cache-miss path with a useless entry).
      if (delivery.handoffCode) {
        try {
          await saveHandoffCode(delivery.id, delivery.handoffCode);
        } catch {
          // ignore — the code still rides the nav param below
        }
      }
      router.push({
        pathname: "/delivery-congratulations",
        params: {
          deliveryId: delivery.id,
          orderId: delivery.trackingId,
          from: params.from,
          to: params.to,
          receiver: params.receiver ?? "",
          pickupDate: params.pickupDate,
          pickupTime: params.pickupTime,
          price: String(delivery.estimatedPrice ?? price),
          handoffCode: delivery.handoffCode,
        },
      });
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to create delivery");
    } finally {
      setConfirming(false);
    }
  };

  const packageSummary = [
    params.packageSize,
    weight ? `${weight} kg` : null,
    ...packageTypes.map((id) => PACKAGE_LABELS[id] ?? id),
  ]
    .filter(Boolean)
    .join(", ");
  const pickupDate = params.pickupDate ? formatWireDate(params.pickupDate) : "—";

  return (
    <View style={s.root}>
      {/* ── MAP — explicit height so fitToCoordinates works reliably ── */}
      <View style={[s.mapContainer, { height: mapHeight }]}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={{
            latitude: 3.139,
            longitude: 101.6869,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          }}
          onMapReady={handleMapReady}
        >
          {fromCoord && (
            <Marker coordinate={fromCoord} title="Pickup">
              <View style={s.markerFrom} />
            </Marker>
          )}
          {toCoord && (
            <Marker coordinate={toCoord} title="Destination">
              <MaterialIcons name="location-on" size={38} color={palette.orange} />
            </Marker>
          )}
          {fromCoord && toCoord && (
            <Polyline
              coordinates={[fromCoord, toCoord]}
              strokeColor={palette.greenGraphic}
              strokeWidth={4}
              lineDashPattern={[1, 10]}
            />
          )}
        </MapView>

        {/* Back button and title, floating over the map */}
        <View style={[s.mapBar, { top: insets.top + 16 }]}>
          <View style={s.backBtn}>
            <HeaderIconButton
              icon="arrow-back"
              label="Go back"
              color={palette.ink}
              onPress={() => router.back()}
            />
          </View>
          <View style={s.titlePill}>
            <Text accessibilityRole="header" numberOfLines={1} style={s.titleText}>
              Confirmation
            </Text>
          </View>
        </View>
      </View>

      {/* ── CARDS ── */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.cards}
        showsVerticalScrollIndicator={false}
      >
        <Card style={s.detailsCard}>
          <View style={s.cardHeader}>
            <Text accessibilityRole="header" style={textStyles.h2}>
              Details
            </Text>
            <Chip label={orderId} icon="pricetag-outline" />
          </View>

          <RouteBlock from={params.from ?? "—"} to={params.to ?? "—"} />
          {problem ? (
            <Notice
              tone={problem.temporary ? "warning" : "error"}
              icon={problem.temporary ? "cloud-outline" : "alert-circle-outline"}
              style={s.problem}
            >
              {`${problem.reason} ${
                problem.temporary
                  ? "Please try again later."
                  : "Go back and choose another address."
              }`}
            </Notice>
          ) : null}

          <View style={s.rows}>
            <DetailRow label="Sender" value="You" />
            <DetailRow label="Receiver" value={params.receiver ?? "—"} />
            <DetailRow
              label="Pickup date"
              value={
                params.pickupDate
                  ? `${pickupDate}, ${formatWireTime(params.pickupTime ?? "")}`
                  : "—"
              }
            />
            <DetailRow
              label="Packages"
              value={
                <>
                  <Text style={s.packagesName}>{params.packages ?? "—"}</Text>
                  {packageSummary ? (
                    <Text style={s.packagesSub}>{packageSummary}</Text>
                  ) : null}
                </>
              }
            />
          </View>
        </Card>

        {/* Promo code — previews a discount; the backend re-validates + applies at create() */}
        <Card>
          <Text accessibilityRole="header" style={textStyles.h2}>
            Promo code
          </Text>
          <View style={s.promo}>
            <PromoCodeInput
              orderTotal={price}
              onApplied={setPromo}
              onCleared={() => setPromo(null)}
            />
          </View>
        </Card>
      </ScrollView>

      {/* ── BOTTOM BAR ── */}
      <BottomBar>
        <View style={s.priceBlock}>
          <Text style={textStyles.small}>
            {unavailable
              ? "Not available"
              : priceError
                ? "Price unavailable"
                : priceLoading || price == null
                  ? "Getting price…"
                  : "Total"}
          </Text>
          <Text style={s.priceValue}>
            {unavailable || priceError
              ? "—"
              : formatCurrency(
                  promo?.valid && promo.finalTotal != null
                    ? promo.finalTotal
                    : price,
                )}
          </Text>
        </View>

        <Button
          label="Deliver now"
          icon="paper-plane-outline"
          style={s.confirmBtn}
          loading={confirming}
          disabled={!canConfirm && !confirming}
          onPress={handleConfirm}
        />
      </BottomBar>
    </View>
  );
}

// ==================== STYLES ====================

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.ground,
  },
  mapContainer: {
    width: "100%",
    overflow: "hidden",
  },
  mapBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
    alignItems: "center",
    justifyContent: "center",
    ...floatingShadow,
  },
  titlePill: {
    flexShrink: 1,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: palette.white,
    justifyContent: "center",
    ...floatingShadow,
  },
  titleText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: palette.ink,
  },
  markerFrom: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 5,
    borderColor: palette.greenGraphic,
    backgroundColor: palette.white,
  },
  // Cards
  scroll: {
    flex: 1,
  },
  cards: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  detailsCard: {
    paddingBottom: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  problem: {
    marginTop: 14,
  },
  rows: {
    marginTop: 14,
  },
  packagesName: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "right",
    color: palette.ink,
  },
  packagesSub: {
    ...textStyles.small,
    fontWeight: "500",
    textAlign: "right",
  },
  promo: {
    marginTop: 12,
  },
  // Bottom bar
  priceBlock: {
    minWidth: 84,
  },
  priceValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: palette.ink,
  },
  confirmBtn: {
    flex: 1,
  },
});
