import { CameraView } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderIconButton, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, floatingShadow, radius, spacing, textStyles } from "@/styles/common";
import { CameraGate } from "../../components/CameraGate";
import { proofApi } from "../../services/proofApi";
import { reasonOf } from "@/hooks/useLoaded";

// Sharp enough for the card, and about 0.2 MB. In full size a photo is several times the 1 MB that
// the server takes. iOS only knows a few sizes. Android takes the nearest one that the camera has,
// and prefers 4:3.
const pictureSize = () => (Platform.OS === "ios" ? "1280x720" : "1280x960");

export function ProofCaptureScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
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
      await proofApi.submit(params.id, { photoBase64: photo?.base64 });
      router.back();
    } catch (failure) {
      Alert.alert(t("Couldn't save the photo"), reasonOf(failure));
    } finally {
      setUploading(false);
    }
  };

  return (
    <CameraGate title={t("Delivery photo")} reason={t("photograph the delivered package as proof")}>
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
              <HeaderIconButton icon="arrow-back" label={t("Go back")} onPress={() => router.back()} />
            </View>
            <View style={styles.titlePill}>
              <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
                {t("Delivery photo")}
              </Text>
            </View>
          </View>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 32 }]}>
            <Text style={styles.hint}>
              {t("Photograph the delivered package as proof of delivery")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("Take photo")}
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
    </CameraGate>
  );
}

// Literal colours are allowed here: they sit over the camera picture.
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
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
});
