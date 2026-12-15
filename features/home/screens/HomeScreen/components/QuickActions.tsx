import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, MenuRow, Text, renderIcon } from "@/components/ui";
import { colors, commonStyles, radius, textStyles } from "@/styles/common";
import type { QuickAction, QuickActionKey } from "../HomeScreen.types";
import { SectionHeader } from "./SectionHeader";

interface QuickActionsProps {
  actions: QuickAction[];
}

export function QuickActions({ actions }: QuickActionsProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [packageModalVisible, setPackageModalVisible] = useState(false);

  const handleActionPress = (key: QuickActionKey) => {
    switch (key) {
      case "new":
        router.push("/create-delivery");
        break;
      case "workflow":
        setPackageModalVisible(true);
        break;
      case "track":
        router.push("/track-package");
        break;
      case "price":
        router.push("/price-estimation");
        break;
    }
  };

  const handleWorkflow = (workflowId: string) => {
    setPackageModalVisible(false);
    router.push({ pathname: "/workflow", params: { workflowId } });
  };

  return (
    <>
      <Animated.View entering={FadeInDown.delay(100).duration(500).springify()}>
        <SectionHeader title="Quick actions" />
        <View style={styles.grid}>
          {actions.map((action, index) => {
            // The first action is the main one: a green tile; the rest sit on mint.
            const primary = index === 0;
            return (
              <Pressable
                key={action.key}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                style={styles.tile}
                onPress={() => handleActionPress(action.key)}
              >
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={[styles.tileIcon, { backgroundColor: primary ? colors.primary.DEFAULT : colors.mint }]}
                >
                  {renderIcon(action.icon, primary ? colors.white : colors.primary.dark, 26)}
                </View>
                <Text style={styles.tileLabel}>{action.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      {/* Package workflow picker modal */}
      <Modal
        visible={packageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPackageModalVisible(false)}
      >
        <Pressable style={commonStyles.scrim} onPress={() => setPackageModalVisible(false)}>
          <Pressable
            style={[commonStyles.sheet, { paddingBottom: 20 + insets.bottom }]}
            onPress={() => {}}
          >
            <View style={commonStyles.sheetHandle} />

            <Text accessibilityRole="header" style={commonStyles.sheetTitle}>
              Package workflow
            </Text>
            <Text style={styles.sheetSubtitle}>Choose the workflow for your package</Text>

            <View style={styles.options}>
              <MenuRow
                first
                icon="arrow-up-circle-outline"
                title="Load package"
                subtitle="Load your package into the drone"
                onPress={() => handleWorkflow("load_package")}
              />
              <MenuRow
                icon="arrow-down-circle-outline"
                title="Unload package"
                subtitle="Collect your package from the drone"
                onPress={() => handleWorkflow("unload_package")}
              />
            </View>

            <Button
              label="Cancel"
              variant="secondary"
              size="md"
              onPress={() => setPackageModalVisible(false)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginHorizontal: 16,
  },
  tile: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 10,
    padding: 14,
    borderRadius: radius.card,
    backgroundColor: colors.white,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.tile,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.text.primary,
  },
  sheetSubtitle: {
    ...textStyles.small,
    marginTop: 2,
  },
  options: {
    marginTop: 8,
    marginBottom: 12,
  },
});
