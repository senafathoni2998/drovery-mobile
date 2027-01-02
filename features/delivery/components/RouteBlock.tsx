import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DottedLine, Text } from "@/components/ui";
import { t } from "@/i18n";
import { palette, textStyles } from "@/styles/common";

interface RouteBlockProps {
  from: string;
  to: string;
  style?: StyleProp<ViewStyle>;
  /** Caps the From and To values; they wrap freely when omitted. */
  numberOfLines?: number;
}

/**
 * Pickup and drop-off one above the other, joined by a dotted line: a green ring
 * for the pickup, an orange pin for the drop-off. Decorative marks are hidden from
 * screen readers; "From" and "To" carry the meaning.
 */
export function RouteBlock({ from, to, style, numberOfLines }: RouteBlockProps) {
  return (
    <View style={style}>
      <View style={styles.row}>
        <View style={styles.markColumn} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={styles.ring} />
          <DottedLine testID="route-connector" style={styles.dots} />
        </View>
        <View style={[styles.body, styles.bodyFirst]}>
          <Text style={styles.label}>{t("From")}</Text>
          <Text style={styles.value} numberOfLines={numberOfLines}>
            {from}
          </Text>
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.pinColumn} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Ionicons name="location-outline" size={22} color={palette.orange} />
        </View>
        <View style={styles.body}>
          <Text style={styles.label}>{t("To")}</Text>
          <Text style={styles.value} numberOfLines={numberOfLines}>
            {to}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 12,
  },
  markColumn: {
    width: 24,
    alignItems: "center",
    paddingTop: 3,
  },
  pinColumn: {
    width: 24,
    alignItems: "center",
  },
  ring: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 4,
    borderColor: palette.greenGraphic,
    backgroundColor: palette.white,
  },
  dots: {
    marginVertical: 4,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  bodyFirst: {
    paddingBottom: 14,
  },
  label: textStyles.small,
  value: textStyles.bodyStrong,
});
