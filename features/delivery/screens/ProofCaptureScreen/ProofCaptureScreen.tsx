import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, HeaderIconButton, IconBubble, Text } from "@/components/ui";
import { colors, floatingShadow, radius, spacing, textStyles } from "@/styles/common";
import { proofApi } from "../../services/proofApi";

// Sharp enough for the card, and about 0.2 MB. In full size a photo is several times the 1 MB that
// the server takes. iOS only knows a few sizes. Android takes the nearest one that the camera has,
// and prefers 4:3.
const pictureSize = () => (Platform.OS === "ios" ? "1280x720" : "1280x960");

export function ProofCaptureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [uploading, setUploading] = useState(false);

  const handleCapture = async () => {
    if (!params.id || !cameraRef.current || uploading) return;
    setUploading(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.6,
      });

      // Best-effort: stamp the proof with the device's current location.
      let lat: number | undefined;
      let lng: number | undefined;
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.granted) {
          const pos = await Location.getCurrentPositionAsync({});
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        }
      } catch {
        // location is optional
      }

      await proofApi.submit(params.id, {
        photoBase64: photo?.base64 ?? undefined,
        lat,
        lng,
      });
      router.back();
    } catch {
      Alert.alert("Upload failed", "Couldn't save the photo. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  if (!permission) {
    return <View style={styles.center} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <IconBubble icon="camera-outline" size={64} iconSize={30} tone="neutral" />
        <Text style={styles.permissionTitle}>Camera access required</Text>
        <Text style={styles.permissionDesc}>
          Allow camera access to photograph the delivered package as proof.
        </Text>
        <Button label="Allow camera" onPress={requestPermission} style={styles.permissionButton} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* The root bar is dark for white screens; over the camera its icons need to be light. */}
      <StatusBar style="light" />
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        pictureSize={pictureSize()}
      />
      <View style={styles.overlay}>
        <View style={[styles.topBar, { paddingTop: insets.top + spacing.lg }]}>
          <View style={styles.backWrap}>
            <HeaderIconButton icon="arrow-back" label="Go back" onPress={() => router.back()} />
          </View>
          <View style={styles.titlePill}>
            <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
              Delivery photo
            </Text>
          </View>
        </View>

        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 32 }]}>
          <Text style={styles.hint}>
            Photograph the delivered package as proof of delivery
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Take photo"
            accessibilityState={{ disabled: uploading, busy: uploading }}
            style={styles.shutter}
            onPress={handleCapture}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <View style={styles.shutterInner} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// Literal colours are allowed here: they sit over the camera picture.
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl,
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  overlay: { flex: 1, justifyContent: "space-between" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing.lg,
  },
  backWrap: {
    ...floatingShadow,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  // A view, not a clipped Text: overflow hidden would cut the shadow off on iOS.
  titlePill: {
    flexShrink: 1,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    ...floatingShadow,
  },
  title: {
    ...textStyles.bodyStrong,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
  },
  bottomBar: {
    alignItems: "center",
    gap: 18,
    paddingTop: 56,
    paddingHorizontal: 24,
    backgroundColor: "rgba(10,18,13,0.55)",
  },
  hint: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
    color: "#fff",
    textAlign: "center",
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    borderWidth: 4,
    borderColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: radius.pill,
    backgroundColor: "#fff",
  },
  permissionTitle: {
    ...textStyles.h2,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  permissionDesc: {
    ...textStyles.small,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  permissionButton: {
    alignSelf: "center",
    marginTop: spacing.md,
  },
});
