import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, Text } from "@/components/ui";
import { styles } from "../CreateDeliveryScreen.styles";

interface FormSectionProps {
  title: string;
  /** Kept for callers that still pass one; the redesign draws section titles without an icon. */
  icon?: keyof typeof MaterialIcons.glyphMap;
  /** An action at the right end of the title row (the Swap button). */
  action?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** A white card with a heading and its fields, 16 dp apart. */
export function FormSection({ title, action, children, style }: FormSectionProps) {
  return (
    <Card style={[action ? styles.sectionCardWithAction : null, style]}>
      <View style={[styles.sectionHeader, action ? styles.sectionHeaderWithAction : null]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
        {action}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </Card>
  );
}
