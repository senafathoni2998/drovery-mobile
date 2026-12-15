import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "@/components/ui";
import { textStyles } from "@/styles/common";

interface SectionHeaderProps {
  title: string;
  /** A text link at the right edge of the heading row. */
  action?: { label: string; onPress: () => void };
}

/** The heading row above a block of the home page: an h2 and an optional link. */
export function SectionHeader({ title, action }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {action ? (
        <Button variant="text" size="sm" flush label={action.label} onPress={action.onPress} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 44,
    marginHorizontal: 20,
    marginTop: 14,
  },
  title: {
    ...textStyles.h2,
    flexShrink: 1,
  },
});
