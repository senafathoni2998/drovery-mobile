import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { t } from "@/i18n";
import { colors, floatingShadow, palette, radius } from "@/styles/common";

interface OrdersHeaderProps {
  query: string;
  sortBy: string;
  sortVisible: boolean;
  onQueryChange: (value: string) => void;
  onToggleSort: () => void;
  onSelectSort: (option: string) => void;
}

const SORT_OPTIONS = [
  { key: "recent", get label() { return t("Most recent"); } },
  { key: "title", get label() { return t("Title, A to Z"); } },
  { key: "status", get label() { return t("Status"); } },
];

/** The search field, the sort button and the sort menu under the page title. */
export function OrdersHeader({
  query,
  sortBy,
  sortVisible,
  onQueryChange,
  onToggleSort,
  onSelectSort,
}: OrdersHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.search}>
        <View style={styles.searchIcon} pointerEvents="none">
          <Ionicons name="search" size={22} color={colors.text.muted} />
        </View>
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={onQueryChange}
          accessibilityLabel={t("Search by title or ID")}
          placeholder={t("Search by title or ID")}
          placeholderTextColor={colors.text.placeholder}
          returnKeyType="search"
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Sort deliveries")}
        accessibilityState={{ expanded: sortVisible }}
        style={styles.sortButton}
        onPress={onToggleSort}
      >
        <Ionicons name="options-outline" size={22} color={colors.text.primary} />
      </Pressable>

      {sortVisible && (
        <View style={styles.menu}>
          {SORT_OPTIONS.map((option) => {
            const selected = sortBy === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected }}
                style={styles.option}
                onPress={() => onSelectSort(option.key)}
              >
                <Text style={styles.optionText}>{option.label}</Text>
                {selected && <Ionicons name="checkmark" size={20} color={colors.primary.DEFAULT} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
    // The menu's own zIndex only counts inside this row; the row must sit above the tabs.
    zIndex: 1,
  },
  search: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  searchIcon: {
    position: "absolute",
    left: 14,
    zIndex: 1,
  },
  searchInput: {
    minHeight: 48,
    paddingLeft: 44,
    paddingRight: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    fontSize: 16,
    color: colors.text.primary,
  },
  sortButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  menu: {
    ...floatingShadow,
    position: "absolute",
    top: 56,
    right: 0,
    zIndex: 100,
    width: 216,
    padding: 6,
    borderWidth: 1,
    borderColor: palette.hairline,
    borderRadius: radius.tile,
    backgroundColor: colors.white,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  optionText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
    color: colors.text.primary,
  },
});
