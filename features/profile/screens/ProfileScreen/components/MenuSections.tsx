import React from "react";
import { StyleSheet, View } from "react-native";
import { Card, MenuRow, Text } from "@/components/ui";
import type { IoniconName } from "@/components/ui";
import { colors } from "@/styles/common";

export interface MenuItem {
  icon: IoniconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
}

export interface MenuSection {
  title: string;
  items: MenuItem[];
}

interface MenuSectionsProps {
  sections: MenuSection[];
}

export function MenuSections({ sections }: MenuSectionsProps) {
  return (
    <View style={styles.container}>
      {sections.map((section) => (
        <Card key={section.title} style={styles.card}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {section.title}
          </Text>
          {section.items.map((item, itemIndex) => (
            <MenuRow
              key={item.title}
              first={itemIndex === 0}
              icon={item.icon}
              title={item.title}
              subtitle={item.subtitle}
              onPress={item.onPress}
            />
          ))}
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    marginHorizontal: 16,
    marginTop: 12,
  },
  card: {
    paddingTop: 16,
    paddingBottom: 6,
  },
  sectionTitle: {
    marginBottom: 4,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.text.muted,
  },
});
