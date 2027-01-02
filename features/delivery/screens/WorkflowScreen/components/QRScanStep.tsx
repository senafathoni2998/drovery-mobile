import { Ionicons } from "@expo/vector-icons";
import { CameraView } from "expo-camera";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, IconBubble, InlineError, Text } from "@/components/ui";
import { CameraGate } from "@/features/delivery/components/CameraGate";
import { readDeliveryQR } from "@/features/delivery/utils/readDeliveryQR";
import { t } from "@/i18n";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import type { QRScanStepData } from "../../../workflow/types";

interface Props {
  step: QRScanStepData;
  deliveryId: string;
  /** The server says that this drone is there for this delivery. */
  onVerified: () => void;
  /** Goes on without knowing that. */
  onSkip: () => void;
}

type Scan = "idle" | "scanning" | "checking" | "verified" | { problem: string };

/**
 * Checks that this is the right drone. Any QR code used to do, with "Drone identity verified"
 * below it.
 */
export function QRScanStep({ step, deliveryId, onVerified, onSkip }: Props) {
  const [scan, setScan] = useState<Scan>("idle");

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scan !== "scanning") return;
    setScan("checking");
    const found = await readDeliveryQR(data);
    if (found.problem !== undefined) setScan({ problem: found.problem });
    else if (found.deliveryId !== deliveryId) setScan({ problem: t("This drone is for another delivery.") });
    else {
      setScan("verified");
      onVerified();
    }
  };

  if (scan === "scanning") {
    return (
      <CameraGate reason={t("scan the QR code of the drone")}>
        <View style={styles.cameraContainer}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            onBarcodeScanned={handleBarcodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          />
          {/* Viewfinder overlay */}
          <View style={styles.cameraOverlay}>
            <View style={styles.viewfinder}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            <Text style={styles.cameraHint}>{t("Point at the drone's QR code")}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Cancel")}
            style={styles.cancelScan}
            onPress={() => setScan("idle")}
          >
            <Ionicons name="close" size={20} color="#fff" />
            <Text style={styles.cancelScanText}>{t("Cancel")}</Text>
          </Pressable>
        </View>
      </CameraGate>
    );
  }

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      {scan === "verified" ? (
        // Success state
        <View style={styles.successBox}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={28} color={palette.white} />
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.successTitle}>
            {t("The right drone")}
          </Text>
          <Text style={styles.successDesc}>{t("It is here for your delivery.")}</Text>
        </View>
      ) : (
        // Idle state — prompt to scan
        <View style={styles.scanPrompt}>
          <IconBubble icon="qr-code-outline" size={88} iconSize={44} tone="mint" />
          <Text style={styles.hint}>{step.hint}</Text>
          {typeof scan === "object" ? <InlineError message={scan.problem} style={styles.problem} /> : null}
          <Button
            label={typeof scan === "object" ? t("Scan again") : t("Open scanner")}
            size="md"
            icon="camera-outline"
            style={styles.scanButton}
            loading={scan === "checking"}
            onPress={() => setScan("scanning")}
          />
          <Button label={t("Continue without scanning")} variant="text" size="sm" onPress={onSkip} />
        </View>
      )}
    </View>
  );
}

const VF = 180;
const CW = 18;
const CB = 3;

const styles = StyleSheet.create({
  instruction: {
    ...textStyles.body,
    lineHeight: 22,
    marginTop: 12,
    color: colors.text.muted,
  },
  // Camera view: literal colours are allowed over the camera picture.
  cameraContainer: {
    height: 300,
    marginTop: 18,
    borderRadius: radius.tile,
    overflow: "hidden",
    position: "relative",
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.xl,
  },
  viewfinder: {
    width: VF,
    height: VF,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: CW,
    height: CW,
    borderColor: "#fff",
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: CB, borderLeftWidth: CB, borderTopLeftRadius: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: CB, borderRightWidth: CB, borderTopRightRadius: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: CB, borderLeftWidth: CB, borderBottomLeftRadius: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: CB, borderRightWidth: CB, borderBottomRightRadius: 4 },
  cameraHint: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  cancelScan: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  cancelScanText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  // Idle state
  scanPrompt: {
    alignItems: "center",
    marginTop: 18,
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: colors.text.muted,
  },
  problem: {
    marginTop: 12,
  },
  scanButton: {
    alignSelf: "center",
    marginTop: 14,
  },
  // Success state
  successBox: {
    alignItems: "center",
    marginTop: 18,
    paddingTop: 18,
    paddingBottom: 8,
    paddingHorizontal: 16,
    borderRadius: radius.tile,
    backgroundColor: colors.mint,
  },
  successIcon: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primary.DEFAULT,
  },
  successTitle: {
    ...textStyles.h2,
    marginTop: 12,
    textAlign: "center",
  },
  successDesc: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: palette.ink,
  },
});
