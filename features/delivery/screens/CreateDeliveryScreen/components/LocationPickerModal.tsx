import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Button, HeaderIconButton, IconBubble, Text, TextInput } from "@/components/ui";
import MapView, { Marker, Region } from "react-native-maps";
import * as Location from "expo-location";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, commonStyles, floatingShadow, radius, textStyles } from "@/styles/common";
import { geoApi } from "@/features/delivery/services/geoApi";
import { getCurrentCoordsSafely } from "@/features/delivery/utils/currentLocation";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const HEADERS = {
  "Accept-Language": "en",
  "User-Agent": "Drovery/1.0",
};

const DEFAULT_REGION: Region = {
  latitude: 3.139,
  longitude: 101.6869,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

interface SearchResult {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
}

interface Props {
  visible: boolean;
  title: string;
  /** Names what is being picked ("Pickup"), shown above the chosen address. */
  label?: string;
  onConfirm: (address: string) => void;
  onCancel: () => void;
}

export function LocationPickerModal({ visible, title, label, onConfirm, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState("");
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [locatingCurrent, setLocatingCurrent] = useState(false);

  // Center map on user's current location when modal opens
  useEffect(() => {
    if (!visible) return;
    setMarker(null);
    setAddress("");
    setSearchText("");
    setResults([]);
    (async () => {
      // getCurrentCoordsSafely never rejects. That matters here: this IIFE is
      // not awaited and has no catch, so a rejection would escape unhandled.
      const coords = await getCurrentCoordsSafely(Location.Accuracy.Balanced);
      if (!coords) return; // no permission, no fix, or location services off
      const region: Region = {
        ...coords,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      };
      mapRef.current?.animateToRegion(region, 600);
    })();
  }, [visible]);

  const reverseGeocode = async (lat: number, lng: number) => {
    setReversing(true);
    try {
      // Backend /geo/reverse (keyed/rate-managed) instead of Nominatim directly. The
      // multi-result autocomplete (searchAddress) stays on Nominatim — /geo has no list search.
      const found = (await geoApi.reverse(lat, lng)) ?? "";
      setAddress(found);
      setSearchText(found);
    } catch {
      setAddress("");
    } finally {
      setReversing(false);
    }
  };

  const searchAddress = async (query: string) => {
    if (!query.trim()) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await fetch(
        `${NOMINATIM}/search?q=${encodeURIComponent(query)}&format=json&limit=5`,
        { headers: HEADERS },
      );
      const data: SearchResult[] = await res.json();
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => searchAddress(text), 500);
  };

  const handleMapPress = (e: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setMarker({ lat: latitude, lng: longitude });
    setResults([]);
    Keyboard.dismiss();
    reverseGeocode(latitude, longitude);
    mapRef.current?.animateToRegion(
      { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
      400,
    );
  };

  const handleUseCurrentLocation = async () => {
    setLocatingCurrent(true);
    try {
      const coords = await getCurrentCoordsSafely(Location.Accuracy.High);
      if (!coords) return;
      const { latitude, longitude } = coords;
      setMarker({ lat: latitude, lng: longitude });
      setResults([]);
      Keyboard.dismiss();
      mapRef.current?.animateToRegion(
        { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        400,
      );
      reverseGeocode(latitude, longitude);
    } finally {
      setLocatingCurrent(false);
    }
  };

  const handleSelectResult = (result: SearchResult) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setMarker({ lat, lng });
    setAddress(result.display_name);
    setSearchText(result.display_name);
    setResults([]);
    Keyboard.dismiss();
    mapRef.current?.animateToRegion(
      { latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 },
      400,
    );
  };

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent>
      <View style={s.container}>
        {/* Map */}
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={DEFAULT_REGION}
          onPress={handleMapPress}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {marker && (
            <Marker
              coordinate={{ latitude: marker.lat, longitude: marker.lng }}
              pinColor={colors.primary.DEFAULT}
            />
          )}
        </MapView>

        {/* Floating header, search and results */}
        <View style={[s.top, { paddingTop: insets.top + 16 }]} pointerEvents="box-none">
          <View style={s.titleRow} pointerEvents="box-none">
            <View style={s.closeBtn}>
              <HeaderIconButton icon="close" label="Close" onPress={onCancel} />
            </View>
            <View style={s.titlePill}>
              <Text accessibilityRole="header" numberOfLines={1} style={s.title}>
                {title}
              </Text>
            </View>
          </View>

          <View style={s.searchBar}>
            <MaterialIcons name="search" size={22} color={colors.primary.DEFAULT} />
            <TextInput
              accessibilityLabel="Search an address"
              style={s.searchInput}
              placeholder="Search an address..."
              placeholderTextColor={colors.text.placeholder}
              value={searchText}
              onChangeText={handleSearchChange}
              returnKeyType="search"
              onSubmitEditing={() => searchAddress(searchText)}
            />
            {searching && <ActivityIndicator size="small" color={colors.primary.DEFAULT} />}
            {searchText.length > 0 && !searching && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={s.clearBtn}
                onPress={() => { setSearchText(""); setResults([]); }}
              >
                <MaterialIcons name="close" size={20} color={colors.text.muted} />
              </Pressable>
            )}
          </View>

          {/* Dropdown results */}
          {results.length > 0 && (
            <View style={s.dropdown}>
              <FlatList
                data={results}
                keyExtractor={(item) => item.place_id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.display_name}
                    style={s.resultItem}
                    onPress={() => handleSelectResult(item)}
                  >
                    <MaterialIcons name="location-on" size={18} color={colors.primary.DEFAULT} />
                    <Text style={s.resultText} numberOfLines={2}>
                      {item.display_name}
                    </Text>
                  </Pressable>
                )}
                ItemSeparatorComponent={() => <View style={s.divider} />}
              />
            </View>
          )}
        </View>

        {/* Bottom sheet */}
        <View style={[commonStyles.sheet, s.sheet, { paddingBottom: 20 + insets.bottom }]}>
          <View style={commonStyles.sheetHandle} />
          <View style={s.addressRow}>
            <IconBubble icon="location-outline" tone="mint" />
            <View style={s.addressBody}>
              {label ? <Text style={textStyles.small}>{label}</Text> : null}
              {reversing ? (
                <ActivityIndicator style={s.spinner} color={colors.primary.DEFAULT} />
              ) : (
                <Text style={[s.addressText, !address && s.addressEmpty]} numberOfLines={2}>
                  {address || "Tap on the map to select a location"}
                </Text>
              )}
            </View>
          </View>

          <Button
            label={locatingCurrent ? "Getting location…" : "Use my current location"}
            variant="secondary"
            size="md"
            icon="locate-outline"
            disabled={locatingCurrent}
            onPress={handleUseCurrentLocation}
            style={s.currentBtn}
          />
          <Button
            label="Pick location"
            disabled={!address}
            onPress={() => address && onConfirm(address)}
            style={s.pickBtn}
          />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    gap: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  closeBtn: {
    ...floatingShadow,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  titlePill: {
    ...floatingShadow,
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.text.primary,
  },
  searchBar: {
    ...floatingShadow,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text.primary,
  },
  clearBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  dropdown: {
    ...floatingShadow,
    maxHeight: 220,
    borderRadius: radius.card,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  resultText: {
    ...textStyles.body,
    flex: 1,
    color: colors.text.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.DEFAULT,
  },
  sheet: {
    ...floatingShadow,
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addressBody: {
    flex: 1,
    minWidth: 0,
  },
  spinner: {
    alignSelf: "flex-start",
  },
  addressText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  addressEmpty: {
    fontWeight: "400",
    color: colors.text.muted,
  },
  currentBtn: {
    marginTop: 14,
  },
  pickBtn: {
    marginTop: 10,
  },
});
