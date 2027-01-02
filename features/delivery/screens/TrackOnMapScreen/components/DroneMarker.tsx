import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { AnimatedRegion, MarkerAnimated, type LatLng } from "react-native-maps";
import { DroneIcon } from "@/components/ui";
import { palette } from "@/styles/common";

interface DroneMarkerProps {
  position: LatLng;
  /** Whether the drone still moves. One that is done does not pulse. */
  isLive: boolean;
}

/** The drone, where it said that it is. It glides to each new position instead of jumping there. */
export function DroneMarker({ position: { latitude, longitude }, isLive }: DroneMarkerProps) {
  const region = useRef(
    new AnimatedRegion({ latitude, longitude, latitudeDelta: 0, longitudeDelta: 0 }),
  ).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    region
      .timing({
        // react-native-maps' AnimatedRegion.timing accepts lat/lng directly;
        // the typings incorrectly require `toValue`, so cast the config.
        latitude,
        longitude,
        latitudeDelta: 0,
        longitudeDelta: 0,
        duration: 3500,
        useNativeDriver: false,
      } as any)
      .start();
  }, [region, latitude, longitude]);

  useEffect(() => {
    if (!isLive) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.4, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, isLive]);

  return (
    // react-native-maps documents passing an AnimatedRegion here, but its
    // typings (with RN 0.83's Animated types) expect a plain LatLng.
    <MarkerAnimated coordinate={region as any} anchor={{ x: 0.5, y: 0.5 }}>
      <View style={styles.wrapper}>
        <Animated.View style={[styles.pulse, { transform: [{ scale: pulse }] }]} />
        <View style={styles.marker}>
          <DroneIcon size={20} color={palette.white} />
        </View>
      </View>
    </MarkerAnimated>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 56,
  },
  pulse: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: palette.greenGraphic,
    opacity: 0.22,
  },
  marker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: palette.white,
    backgroundColor: palette.green,
    justifyContent: "center",
    alignItems: "center",
  },
});
