import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import QRCode from "react-native-qrcode-svg";
import { colors, palette, radius, textStyles } from "@/styles/common";
import { workflowApi } from "@/features/delivery/services/workflowApi";
import type { QRDisplayStepData } from "../../../workflow/types";

interface Props {
  step: QRDisplayStepData;
  deliveryId?: string;
}

export function QRDisplayStep({ step, deliveryId }: Props) {
  // Fetch the backend-signed handoff payload and render it as a real, scannable QR.
  const [payload, setPayload] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!deliveryId) return;
    let active = true;
    setPayload(null);
    setFailed(false);
    workflowApi
      .generateQR(deliveryId)
      .then((res) => {
        if (active) setPayload(res.payload);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [deliveryId]);

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      <View style={styles.qrBox}>
        <View style={styles.qrContent}>
          {payload ? (
            <QRCode
              value={payload}
              size={168}
              color={palette.ink}
              backgroundColor={colors.background}
            />
          ) : failed ? (
            <Ionicons name="qr-code" size={120} color={colors.text.primary} />
          ) : (
            <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
          )}
        </View>
        {/* Corner marks */}
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

      {deliveryId && <Text style={styles.deliveryId}>{deliveryId}</Text>}

      <View style={styles.hintRow}>
        <Ionicons name="information-circle-outline" size={18} color={colors.text.muted} />
        <Text style={styles.hint}>{step.hint}</Text>
      </View>
    </View>
  );
}

const CORNER = 26;
const CORNER_W = 4;

const styles = StyleSheet.create({
  instruction: {
    ...textStyles.body,
    lineHeight: 22,
    marginTop: 12,
    color: colors.text.muted,
  },
  qrBox: {
    alignSelf: "center",
    marginTop: 18,
    padding: 20,
    borderRadius: radius.card,
    backgroundColor: colors.background,
  },
  qrContent: {
    width: 168,
    height: 168,
    alignItems: "center",
    justifyContent: "center",
  },
  corner: {
    position: "absolute",
    width: CORNER,
    height: CORNER,
    borderColor: colors.primary.DEFAULT,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_W,
    borderLeftWidth: CORNER_W,
    borderTopLeftRadius: radius.card,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_W,
    borderRightWidth: CORNER_W,
    borderTopRightRadius: radius.card,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_W,
    borderLeftWidth: CORNER_W,
    borderBottomLeftRadius: radius.card,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_W,
    borderRightWidth: CORNER_W,
    borderBottomRightRadius: radius.card,
  },
  deliveryId: {
    ...textStyles.caption,
    marginTop: 8,
    textAlign: "center",
    letterSpacing: 1,
  },
  hintRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 14,
  },
  hint: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
});
