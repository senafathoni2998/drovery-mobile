import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Svg, { Circle } from "react-native-svg";
import { Button, DottedLine, DroneGroup, DroneIcon, StatusChip, Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, palette, radius, textStyles } from "@/styles/common";
import type { Delivery } from "../HomeScreen.types";

interface CurrentDeliveryProps {
  delivery: Delivery;
}

const KNOB = 28;

/** "11:00 AM" -> the time and the period, so the period can be set smaller. */
function splitPeriod(value: string): { time: string; period?: string } {
  const match = /^(.+?)\s*(AM|PM)$/i.exec(value);
  return match ? { time: match[1], period: match[2] } : { time: value };
}

/** The first active delivery, with its way points and the two ways into it. */
export function CurrentDelivery({ delivery }: CurrentDeliveryProps) {
  const router = useRouter();
  const { time, period } = splitPeriod(delivery.when?.time ?? "");
  // An exception (e.g. returning to base) must not read as normal progress.
  const progressColor = delivery.exception ? colors.warning : palette.greenGraphic;
  const knobColor = delivery.exception ? colors.warning : colors.primary.DEFAULT;
  const isWaitingForCode = delivery.status === "AWAITING_HANDOFF";
  const openDetail = () =>
    router.push({ pathname: "/delivery-detail", params: { id: delivery.deliveryId } });

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.hidden}>
        {t("Current delivery")}
      </Text>

      <View style={styles.topRow}>
        <StatusChip status={delivery.status} />
        <Text style={styles.small}>ID {delivery.id}</Text>
      </View>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.art}
      >
        <Svg width={140} height={112} viewBox="0 0 140 112">
          <Circle cx={78} cy={58} r={50} fill={colors.mint} />
          <Circle cx={118} cy={24} r={12} fill={colors.white} />
          <DroneGroup x={78} y={22} scale={0.62} payload="parcel" />
        </Svg>
      </View>

      <View style={styles.timeBlock}>
        <Text style={styles.small}>{delivery.when?.label}</Text>
        <Text style={styles.time}>
          {time}
          {period ? <Text style={styles.period}> {period}</Text> : null}
        </Text>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityLabel={t("Delivery progress")}
        accessibilityValue={{ min: 0, max: 100, now: delivery.progress }}
        style={styles.progress}
      >
        <View style={styles.track} />
        <View style={[styles.fill, { width: `${delivery.progress}%`, backgroundColor: progressColor }]} />
        <View
          style={[styles.knob, { left: `${delivery.progress}%`, backgroundColor: knobColor }]}
        >
          <DroneIcon size={16} color={colors.white} />
        </View>
      </View>

      <View style={styles.facts}>
        <View style={styles.factRow}>
          <Text style={styles.factLabel}>{t("Package")}</Text>
          <Text style={styles.factValue}>{delivery.title}</Text>
        </View>
        {delivery.receiver ? (
          <View style={styles.factRow}>
            <Text style={styles.factLabel}>{t("Receiver")}</Text>
            <Text style={styles.factValue}>{delivery.receiver}</Text>
          </View>
        ) : null}
      </View>

      {delivery.fromAddress || delivery.toAddress ? (
        <View style={styles.route}>
          <View style={styles.stop}>
            <View style={styles.rail}>
              <View style={styles.ring} />
              <DottedLine testID="route-connector" style={styles.connector} />
            </View>
            <View style={[styles.stopText, styles.stopTextFrom]}>
              <Text style={styles.small}>{t("From")}</Text>
              <Text style={styles.address}>{delivery.fromAddress}</Text>
            </View>
          </View>
          <View style={styles.stop}>
            <View style={styles.pin}>
              <Ionicons name="location-outline" size={22} color={palette.orange} />
            </View>
            <View style={styles.stopText}>
              <Text style={styles.small}>{t("To")}</Text>
              <Text style={styles.address}>{delivery.toAddress}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.actions}>
        {isWaitingForCode ? (
          <Button label={t("Enter code")} size="md" style={styles.action} onPress={openDetail} />
        ) : null}
        <Button
          label={t("Track on map")}
          size="md"
          variant={isWaitingForCode ? "secondary" : "primary"}
          style={styles.action}
          onPress={() =>
            router.push({ pathname: "/track-on-map", params: { id: delivery.deliveryId } })
          }
        />
        {isWaitingForCode ? null : (
          <Button
            label={t("View details")}
            size="md"
            variant="secondary"
            style={styles.action}
            onPress={openDetail}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: 12,
    marginHorizontal: 16,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderRadius: radius.sheet,
    backgroundColor: colors.white,
  },
  // A heading for screen readers; the panel shows no title of its own.
  hidden: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  small: {
    ...textStyles.small,
  },
  art: {
    position: "absolute",
    top: 40,
    right: 10,
    width: 140,
    height: 112,
  },
  // Tall enough that the progress bar starts below the drone picture.
  timeBlock: {
    minHeight: 86,
    marginTop: 16,
  },
  time: {
    fontSize: 48,
    lineHeight: 52,
    fontWeight: "800",
    color: colors.primary.dark,
  },
  period: {
    fontSize: 22,
    lineHeight: 28,
    color: colors.text.primary,
  },
  progress: {
    height: KNOB,
  },
  track: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 11,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 11,
    height: 6,
    borderRadius: radius.pill,
  },
  knob: {
    position: "absolute",
    top: 0,
    marginLeft: -KNOB / 2,
    width: KNOB,
    height: KNOB,
    borderWidth: 2,
    borderColor: colors.white,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  facts: {
    marginTop: 10,
    gap: 2,
  },
  factRow: {
    flexDirection: "row",
  },
  factLabel: {
    width: 84,
    fontSize: 14,
    lineHeight: 22,
    color: colors.text.muted,
  },
  factValue: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
    color: colors.text.primary,
  },
  route: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
  stop: {
    flexDirection: "row",
    gap: 12,
  },
  rail: {
    alignItems: "center",
    width: 24,
    paddingTop: 3,
  },
  ring: {
    width: 14,
    height: 14,
    borderWidth: 4,
    borderColor: palette.greenGraphic,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  connector: {
    marginVertical: 4,
  },
  pin: {
    width: 24,
    alignItems: "center",
  },
  stopText: {
    flex: 1,
    minWidth: 0,
  },
  stopTextFrom: {
    paddingBottom: 14,
  },
  address: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    color: colors.text.primary,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  action: {
    flex: 1,
  },
});
