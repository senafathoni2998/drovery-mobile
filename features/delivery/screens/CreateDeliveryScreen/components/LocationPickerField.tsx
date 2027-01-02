import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DottedLine, Text } from "@/components/ui";
import type { AddressShortcut } from "@/features/addresses/hooks/useAddressShortcuts";
import { t } from "@/i18n";
import { colors, radius, textStyles } from "@/styles/common";
import { styles } from "../CreateDeliveryScreen.styles";
import { LocationPickerModal } from "./LocationPickerModal";

interface LocationPickerFieldProps {
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  editable?: boolean;
  /** Addresses to offer while the field is empty. */
  shortcuts?: AddressShortcut[];
  /**
   * Draws the field as a stop on the route: a green ring for the pickup, an orange
   * pin for the drop-off, with a dotted line from the pickup down to the next stop.
   * Without it the field is a plain outlined box.
   */
  kind?: "pickup" | "dropoff";
  /** Title of the map sheet. Defaults to "Set <label>". */
  modalTitle?: string;
}

export function LocationPickerField({
  label,
  placeholder,
  value,
  error,
  onChange,
  editable = true,
  shortcuts = [],
  kind,
  modalTitle,
}: LocationPickerFieldProps) {
  const [show, setShow] = useState(false);

  const labelText = <Text style={kind ? textStyles.small : styles.label}>{label}</Text>;

  // Most people send to and from the same few places.
  const shortcutRow =
    !value && editable && shortcuts.length > 0 ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={ls.shortcuts}
        contentContainerStyle={ls.shortcutRow}
      >
        {shortcuts.map((shortcut) => (
          <Pressable
            key={shortcut.address}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${shortcut.label}`}
            hitSlop={{ top: 4, bottom: 4 }}
            style={ls.shortcut}
            onPress={() => onChange(shortcut.address)}
          >
            <Ionicons name={shortcut.icon} size={16} color={colors.primary.dark} />
            <Text style={ls.shortcutText} numberOfLines={1}>
              {shortcut.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    ) : null;

  const valueButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value || placeholder}`}
      accessibilityState={{ disabled: !editable }}
      onPress={() => editable && setShow(true)}
      style={kind ? ls.stopValue : [styles.pickerBox, error && styles.pickerBoxError]}
    >
      {kind ? null : <Ionicons name="location-outline" size={20} color={colors.primary.DEFAULT} />}
      <Text
        style={[
          kind ? textStyles.bodyStrong : styles.pickerText,
          !value && styles.pickerTextPlaceholder,
          kind ? ls.stopText : null,
        ]}
        numberOfLines={kind ? 2 : 1}
      >
        {value || placeholder}
      </Text>
      {kind ? null : <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />}
    </Pressable>
  );

  const errorText = error ? <Text style={styles.errorText}>{error}</Text> : null;

  return (
    <View>
      {kind ? (
        <View style={ls.stop}>
          <View style={ls.glyphColumn} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {kind === "pickup" ? (
              <>
                <View style={ls.ring} />
                <DottedLine testID="route-connector" style={ls.connector} />
              </>
            ) : (
              <Ionicons name="location-outline" size={22} color={colors.orange} />
            )}
          </View>
          <View style={[ls.stopBody, kind === "pickup" && ls.stopBodyAbove]}>
            {labelText}
            {valueButton}
            {errorText}
            {shortcutRow}
          </View>
        </View>
      ) : (
        <View style={styles.inputGroup}>
          {labelText}
          {valueButton}
          {errorText}
          {shortcutRow}
        </View>
      )}

      <LocationPickerModal
        visible={show}
        title={modalTitle ?? t("Set {field}", { field: label })}
        label={label}
        onConfirm={(address) => {
          setShow(false);
          onChange(address);
        }}
        onCancel={() => setShow(false)}
      />
    </View>
  );
}

const ls = StyleSheet.create({
  shortcuts: {
    marginTop: 4,
  },
  shortcutRow: {
    gap: 8,
  },
  shortcut: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    maxWidth: 220,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
  },
  shortcutText: {
    ...textStyles.small,
    flexShrink: 1,
    fontWeight: "600",
    color: colors.primary.dark,
  },
  // A stop on the route
  stop: {
    flexDirection: "row",
    gap: 12,
  },
  glyphColumn: {
    width: 24,
    alignItems: "center",
    paddingTop: 3,
  },
  ring: {
    width: 14,
    height: 14,
    borderWidth: 4,
    borderColor: colors.primary.light,
    borderRadius: 7,
    backgroundColor: colors.white,
  },
  connector: {
    marginVertical: 4,
  },
  stopBody: {
    flex: 1,
    minWidth: 0,
  },
  stopBodyAbove: {
    paddingBottom: 14,
  },
  stopValue: {
    minHeight: 44,
    justifyContent: "center",
  },
  stopText: {
    color: colors.text.primary,
  },
});
