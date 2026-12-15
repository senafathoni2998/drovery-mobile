import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DottedLine, Text } from "@/components/ui";
import { colors, textStyles } from "@/styles/common";
import { styles } from "../CreateDeliveryScreen.styles";
import { LocationPickerModal } from "./LocationPickerModal";

interface LocationPickerFieldProps {
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  editable?: boolean;
  /** User's saved default address from profile */
  userAddress?: string;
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
  userAddress,
  kind,
  modalTitle,
}: LocationPickerFieldProps) {
  const [show, setShow] = useState(false);

  const isUsingMyAddress = !!userAddress && value === userAddress;

  const handleToggleMyAddress = () => {
    if (isUsingMyAddress) {
      onChange("");
    } else if (userAddress) {
      onChange(userAddress);
    }
  };

  const labelRow = (
    <View style={ls.labelRow}>
      <Text style={kind ? textStyles.small : styles.label}>{label}</Text>
      {userAddress && editable && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Use my address"
          accessibilityState={{ checked: isUsingMyAddress }}
          hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
          style={ls.myAddressBtn}
          onPress={handleToggleMyAddress}
        >
          <Ionicons
            name={isUsingMyAddress ? "checkbox" : "square-outline"}
            size={18}
            color={isUsingMyAddress ? colors.primary.dark : colors.text.muted}
          />
          <Text style={[ls.myAddressText, isUsingMyAddress && ls.myAddressTextActive]}>
            Use my address
          </Text>
        </Pressable>
      )}
    </View>
  );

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
            {labelRow}
            {valueButton}
            {errorText}
          </View>
        </View>
      ) : (
        <View style={styles.inputGroup}>
          {labelRow}
          {valueButton}
          {errorText}
        </View>
      )}

      <LocationPickerModal
        visible={show}
        title={modalTitle ?? `Set ${label}`}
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
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  myAddressBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 32,
  },
  myAddressText: {
    ...textStyles.small,
    fontWeight: "600",
  },
  myAddressTextActive: {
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
