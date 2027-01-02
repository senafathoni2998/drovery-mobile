import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui";
import { t } from "@/i18n";
import { colors, radius } from "@/styles/common";

interface HeaderProps {
  userName: string;
  userEmail: string;
  onEdit: () => void;
}

/** "Mika Ratna" -> "MR"; one word gives one letter. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/**
 * The white panel at the top of the profile tab. It runs up behind the status bar,
 * so it adds the top inset itself (once).
 */
export function ProfileHeader({ userName, userEmail, onEdit }: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: 20 + insets.top }]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.avatar}
      >
        <Text style={styles.initials}>{initialsOf(userName)}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.userName}>
          {userName}
        </Text>
        <Text numberOfLines={1} style={styles.userEmail}>
          {userEmail}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Edit profile")}
        style={styles.editButton}
        onPress={onEdit}
      >
        <Ionicons name="pencil-outline" size={20} color={colors.text.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingBottom: 20,
    paddingLeft: 20,
    paddingRight: 16,
    borderBottomLeftRadius: radius.sheet,
    borderBottomRightRadius: radius.sheet,
    backgroundColor: colors.white,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.mint,
  },
  initials: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: colors.primary.dark,
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userName: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: colors.text.primary,
  },
  userEmail: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  editButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
