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
import {
  AppMap,
  Button,
  HeaderIconButton,
  IconBubble,
  Notice,
  Text,
  TextInput,
} from "@/components/ui";
import { Marker, type LatLng, type default as MapView } from "react-native-maps";
import * as Location from "expo-location";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "@/i18n";
import { colors, commonStyles, floatingShadow, radius, textStyles } from "@/styles/common";
import { geoApi, type FoundPlace } from "@/features/delivery/services/geoApi";
import { SERVICE_REGION } from "@/features/delivery/utils/serviceRegion";
import { getCurrentCoordsSafely } from "@/features/delivery/utils/currentLocation";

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
  // Only the last place that was chosen counts: the answer about an earlier one can come in later.
  const chosen = useRef(0);

  const [marker, setMarker] = useState<LatLng | null>(null);
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState<FoundPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  const moveTo = (place: LatLng, delta: number) =>
    mapRef.current?.animateToRegion({ ...place, latitudeDelta: delta, longitudeDelta: delta }, 400);

  /** Puts the pin somewhere. What was known about an earlier place is over. */
  const choose = (place: LatLng | null) => {
    chosen.current += 1;
    setMarker(place);
    setAddress("");
    setProblem(null);
    setNaming(false);
    setResults([]);
    return chosen.current;
  };

  // Starts afresh, around where the customer is.
  useEffect(() => {
    if (!visible) return;
    const opened = choose(null);
    setSearchText("");
    // getCurrentCoordsSafely never rejects. That matters here: nobody would catch it.
    getCurrentCoordsSafely(Location.Accuracy.Balanced).then((coords) => {
      if (coords && opened === chosen.current) moveTo(coords, 0.02);
    });
  }, [visible]);

  const chooseOnMap = async (place: LatLng) => {
    const mine = choose(place);
    Keyboard.dismiss();
    moveTo(place, 0.01);
    setNaming(true);
    const found = await geoApi.reverse(place.latitude, place.longitude).catch(() => null);
    if (mine !== chosen.current) return;
    setNaming(false);
    setAddress(found ?? "");
    setSearchText(found ?? "");
    if (!found) setProblem(t("We can't find the address of this place. Try another one, or search."));
  };

  const chooseResult = (place: FoundPlace) => {
    const at = { latitude: place.lat, longitude: place.lng };
    choose(at);
    setAddress(place.address);
    setSearchText(place.address);
    Keyboard.dismiss();
    moveTo(at, 0.01);
  };

  const search = async () => {
    const query = searchText.trim();
    if (!query || searching) return;
    setSearching(true);
    setProblem(null);
    try {
      const places = await geoApi.search(query);
      setResults(places);
      if (!places.length) setProblem(t("We can't find this address. Try fewer words, or tap on the map."));
    } catch (error) {
      setResults([]);
      setProblem(error instanceof Error ? error.message : t("The search did not work. Try again."));
    } finally {
      setSearching(false);
    }
  };

  const useCurrentLocation = async () => {
    setLocating(true);
    const coords = await getCurrentCoordsSafely(Location.Accuracy.High);
    setLocating(false);
    if (coords) void chooseOnMap(coords);
    else setProblem(t("We can't get your location. Turn it on, or tap on the map."));
  };

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onCancel}>
      <View style={s.container}>
        {/* Map */}
        <AppMap
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={SERVICE_REGION}
          onPress={(e) => void chooseOnMap(e.nativeEvent.coordinate)}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {marker && (
            <Marker coordinate={marker} pinColor={colors.primary.DEFAULT} />
          )}
        </AppMap>

        {/* Floating header, search and results */}
        <View style={[s.top, { paddingTop: insets.top + 16 }]} pointerEvents="box-none">
          <View style={s.titleRow} pointerEvents="box-none">
            <View style={s.closeBtn}>
              <HeaderIconButton icon="close" label={t("Close")} onPress={onCancel} />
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
              accessibilityLabel={t("Search an address")}
              style={s.searchInput}
              placeholder={t("Search an address...")}
              placeholderTextColor={colors.text.placeholder}
              value={searchText}
              onChangeText={(text) => {
                setSearchText(text);
                setResults([]);
              }}
              returnKeyType="search"
              onSubmitEditing={search}
            />
            {searchText.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("Clear search")}
                style={s.clearBtn}
                onPress={() => { setSearchText(""); setResults([]); }}
              >
                <MaterialIcons name="close" size={20} color={colors.text.muted} />
              </Pressable>
            )}
            <Button
              label={t("Search")}
              size="sm"
              loading={searching}
              disabled={!searchText.trim()}
              onPress={search}
            />
          </View>

          {problem ? (
            <Notice tone="error" icon="alert-circle-outline">
              {problem}
            </Notice>
          ) : null}

          {/* Dropdown results */}
          {results.length > 0 && (
            <View style={s.dropdown}>
              <FlatList
                data={results}
                keyExtractor={(item) => `${item.lat},${item.lng}`}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={item.address}
                    style={s.resultItem}
                    onPress={() => chooseResult(item)}
                  >
                    <MaterialIcons name="location-on" size={18} color={colors.primary.DEFAULT} />
                    <Text style={s.resultText} numberOfLines={2}>
                      {item.address}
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
              {naming ? (
                <ActivityIndicator style={s.spinner} color={colors.primary.DEFAULT} />
              ) : (
                <Text style={[s.addressText, !address && s.addressEmpty]} numberOfLines={2}>
                  {address || t("Tap on the map to select a location")}
                </Text>
              )}
            </View>
          </View>

          <Button
            label={locating ? t("Getting location…") : t("Use my current location")}
            variant="secondary"
            size="md"
            icon="locate-outline"
            disabled={locating}
            onPress={useCurrentLocation}
            style={s.currentBtn}
          />
          <Button
            label={t("Pick location")}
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
    paddingVertical: 4,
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
