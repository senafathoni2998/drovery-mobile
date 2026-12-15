import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, IconBubble, Text } from "@/components/ui";
import { colors, palette, radius, spacing, textStyles } from "@/styles/common";
import type { QRScanStepData } from "../../../workflow/types";

interface Props {
  step: QRScanStepData;
  onScanned: () => void; // called when QR is successfully scanned
}

export function QRScanStep({ step, onScanned }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState(false);

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    setScanning(false);
    onScanned();
  };

  if (scanning) {
    if (!permission?.granted) {
      requestPermission();
      return null;
    }

    return (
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
          <Text style={styles.cameraHint}>Point at the drone&apos;s QR code</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          style={styles.cancelScan}
          onPress={() => setScanning(false)}
        >
          <Ionicons name="close" size={20} color="#fff" />
          <Text style={styles.cancelScanText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      {scanned ? (
        // Success state
        <View style={styles.successBox}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={28} color={palette.white} />
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.successTitle}>
            QR code scanned
          </Text>
          <Text style={styles.successDesc}>
            Drone identity verified. Press the button below to continue.
          </Text>
          <Button
            label="Scan again"
            variant="text"
            size="sm"
            onPress={() => {
              setScanned(false);
              setScanning(true);
            }}
          />
        </View>
      ) : (
        // Idle state — prompt to scan
        <View style={styles.scanPrompt}>
          <IconBubble icon="qr-code-outline" size={88} iconSize={44} tone="mint" />
          <Text style={styles.hint}>{step.hint}</Text>
          <Button
            label="Open scanner"
            size="md"
            icon="camera-outline"
            style={styles.scanButton}
            onPress={async () => {
              if (!permission?.granted) {
                const result = await requestPermission();
                if (!result.granted) return;
              }
              setScanning(true);
            }}
          />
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
