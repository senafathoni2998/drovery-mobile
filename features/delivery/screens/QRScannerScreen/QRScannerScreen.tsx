import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, HeaderIconButton, IconBubble, Text } from "@/components/ui";
import { colors, floatingShadow, palette, radius, spacing, textStyles } from "@/styles/common";
import { workflowApi } from "../../services/workflowApi";

export function QRScannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  // Only true once the server has said the code is valid.
  const [verified, setVerified] = useState(false);

  const handleBack = () => router.back();

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    try {
      const result = await workflowApi.validateQR(data);
      if (result.valid) {
        setVerified(true);
        router.back();
      } else {
        Alert.alert("Invalid QR", "This QR code is not valid for this delivery.", [
          { text: "OK", onPress: () => setScanned(false) },
        ]);
      }
    } catch {
      Alert.alert("Error", "Failed to validate QR code.", [
        { text: "OK", onPress: () => setScanned(false) },
      ]);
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
          Allow camera access to scan the sender&apos;s QR code for verification.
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
        style={StyleSheet.absoluteFill}
        facing="back"
        onBarcodeScanned={handleBarcodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        {/* Floating back button and title */}
        <View style={[styles.topBar, { paddingTop: insets.top + spacing.lg }]}>
          <View style={styles.backWrap}>
            <HeaderIconButton icon="arrow-back" label="Go back" onPress={handleBack} />
          </View>
          <View style={styles.titlePill}>
            <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
              Scan QR code
            </Text>
          </View>
        </View>

        {/* Dim top */}
        <View style={styles.dimTop} />

        {/* Middle row: dim | viewfinder | dim */}
        <View style={styles.middleRow}>
          <View style={styles.dimSide} />
          <View style={styles.viewfinder}>
            {verified && (
              <View style={styles.verified}>
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark" size={38} color={palette.green} />
                </View>
              </View>
            )}
            {/* Corner marks */}
            <View style={[styles.corner, styles.cornerTL, verified && styles.cornerOk]} />
            <View style={[styles.corner, styles.cornerTR, verified && styles.cornerOk]} />
            <View style={[styles.corner, styles.cornerBL, verified && styles.cornerOk]} />
            <View style={[styles.corner, styles.cornerBR, verified && styles.cornerOk]} />
          </View>
          <View style={styles.dimSide} />
        </View>

        {/* Dim bottom + hint */}
        <View style={[styles.dimBottom, { paddingBottom: insets.bottom + 32 }]}>
          <Text accessibilityLiveRegion="polite" style={styles.hint}>
            {verified
              ? "QR code verified"
              : scanned
                ? "Checking the QR code…"
                : "Point the camera at the sender's QR code"}
          </Text>
          {scanned && (
            <Button
              label="Scan again"
              variant="secondary"
              size="md"
              color={palette.white}
              style={styles.rescanButton}
              onPress={() => {
                setScanned(false);
                setVerified(false);
              }}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const VIEWFINDER_SIZE = 250;
const CORNER_SIZE = 40;
const CORNER_WIDTH = 6;

// Literal colours are allowed here: they sit over the camera picture.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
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
  overlay: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing.lg,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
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
  dimTop: {
    flex: 1,
    backgroundColor: "rgba(10,18,13,0.62)",
  },
  middleRow: {
    flexDirection: "row",
    height: VIEWFINDER_SIZE,
  },
  dimSide: {
    flex: 1,
    backgroundColor: "rgba(10,18,13,0.62)",
  },
  viewfinder: {
    width: VIEWFINDER_SIZE,
    height: VIEWFINDER_SIZE,
    borderRadius: radius.tile,
  },
  verified: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.tile,
    backgroundColor: "rgba(10,133,55,0.45)",
  },
  verifiedBadge: {
    width: 76,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: "#fff",
  },
  dimBottom: {
    flex: 1,
    backgroundColor: "rgba(10,18,13,0.62)",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.xxl,
    paddingHorizontal: 24,
  },
  hint: {
    color: "#fff",
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  rescanButton: {
    alignSelf: "stretch",
    backgroundColor: "transparent",
    borderColor: "#fff",
  },
  corner: {
    position: "absolute",
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: "#fff",
  },
  cornerOk: {
    borderColor: palette.greenGlow,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: radius.tile,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: radius.tile,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: radius.tile,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: radius.tile,
  },
});
