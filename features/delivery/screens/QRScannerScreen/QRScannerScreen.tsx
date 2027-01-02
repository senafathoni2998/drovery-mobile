import { CameraView } from "expo-camera";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, HeaderIconButton, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, floatingShadow, palette, radius, spacing, textStyles } from "@/styles/common";
import { CameraGate } from "../../components/CameraGate";
import { readDeliveryQR } from "../../utils/readDeliveryQR";

export function QRScannerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Looking for a code, asking the server about one, or the reason why it was not the right one.
  const [isChecking, setIsChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (isChecking || problem) return;
    setIsChecking(true);
    const found = await readDeliveryQR(data);
    setIsChecking(false);
    if (found.problem !== undefined) setProblem(found.problem);
    else router.replace({ pathname: "/delivery-detail", params: { id: found.deliveryId } });
  };

  return (
    <CameraGate title={t("Scan QR code")} reason={t("scan the QR code of a delivery")}>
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
              <HeaderIconButton icon="arrow-back" label={t("Go back")} onPress={() => router.back()} />
            </View>
            <View style={styles.titlePill}>
              <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
                {t("Scan QR code")}
              </Text>
            </View>
          </View>

          {/* Dim top */}
          <View style={styles.dimTop} />

          {/* Middle row: dim | viewfinder | dim */}
          <View style={styles.middleRow}>
            <View style={styles.dimSide} />
            <View style={styles.viewfinder}>
              {/* Corner marks */}
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            <View style={styles.dimSide} />
          </View>

          {/* Dim bottom + hint */}
          <View style={[styles.dimBottom, { paddingBottom: insets.bottom + 32 }]}>
            <Text accessibilityLiveRegion="polite" style={styles.hint}>
              {problem ??
                (isChecking ? t("Checking the QR code…") : t("Point the camera at the QR code of a delivery"))}
            </Text>
            {problem ? (
              <Button
                label={t("Scan again")}
                variant="secondary"
                size="md"
                color={palette.white}
                style={styles.rescanButton}
                onPress={() => setProblem(null)}
              />
            ) : null}
          </View>
        </View>
      </View>
    </CameraGate>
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
