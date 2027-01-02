import { Ionicons } from "@expo/vector-icons";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { LoadProblem, Text } from "@/components/ui";
import QRCode from "react-native-qrcode-svg";
import { t } from "@/i18n";
import { colors, palette, radius, textStyles } from "@/styles/common";
import { workflowApi } from "@/features/delivery/services/workflowApi";
import { useLoaded } from "@/hooks/useLoaded";
import type { QRDisplayStepData } from "../../../workflow/types";

interface Props {
  step: QRDisplayStepData;
  deliveryId: string;
}

/** The code is good for five minutes, and somebody can take longer to walk up to the drone. */
const RENEW_MS = 4 * 60 * 1000;

export function QRDisplayStep({ step, deliveryId }: Props) {
  const { data, error, refetch } = useLoaded(() => workflowApi.generateQR(deliveryId), deliveryId);
  useEffect(() => {
    const timer = setInterval(() => void refetch(), RENEW_MS);
    return () => clearInterval(timer);
  }, [refetch]);

  if (error) {
    return <LoadProblem what={t("your QR code")} reason={error} onRetry={refetch} />;
  }

  return (
    <View>
      <Text style={styles.instruction}>{step.instruction}</Text>

      <View style={styles.qrBox}>
        <View style={styles.qrContent}>
          {data ? (
            <QRCode
              value={data.payload}
              size={168}
              color={palette.ink}
              backgroundColor={colors.background}
            />
          ) : (
            <ActivityIndicator
              size="large"
              color={colors.primary.DEFAULT}
              accessibilityLabel={t("Loading your QR code")}
            />
          )}
        </View>
        {/* Corner marks */}
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
      </View>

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
