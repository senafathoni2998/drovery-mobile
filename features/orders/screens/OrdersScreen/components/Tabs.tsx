import React from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import { Text } from "@/components/ui";
import { colors } from "@/styles/common";
import type { DeliveryStatus } from "../OrdersScreen.types";

interface TabsProps {
  tabs: { key: DeliveryStatus; label: string }[];
  activeTab: DeliveryStatus;
  onTabChange: (tab: DeliveryStatus) => void;
}

/**
 * The status filter of the Delivery tab, drawn as in the design: a row of text tabs
 * on the white header, the selected one with a green line under it. They share the
 * width and scroll sideways when the labels outgrow it (large text).
 */
export function Tabs({ tabs, activeTab, onTabChange }: TabsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
      contentContainerStyle={styles.row}
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected }}
            onPress={() => onTabChange(tab.key)}
            style={[styles.tab, selected ? styles.tabSelected : null]}
          >
            <Text style={[styles.label, selected ? styles.labelSelected : null]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: {
    flexGrow: 0,
    marginTop: 8,
  },
  row: {
    flexGrow: 1,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabSelected: {
    borderBottomColor: colors.primary.DEFAULT,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: colors.text.muted,
  },
  labelSelected: {
    fontWeight: "800",
    color: colors.primary.dark,
  },
});
