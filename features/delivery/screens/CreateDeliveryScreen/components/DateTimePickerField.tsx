import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui";
import { MaterialIcons } from "@expo/vector-icons";
import { colors } from "@/styles/common";
import {
  formatWireDate,
  formatWireTime,
  parseWireDate,
  toWireDate,
} from "@/features/delivery/utils/pickupDateTime";
import { styles } from "../CreateDeliveryScreen.styles";
import { CustomCalendar } from "./CustomCalendar";
import { CustomTimePicker } from "./CustomTimePicker";

interface DateTimePickerFieldProps {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  placeholder: string;
  value: string;
  error?: string;
  mode: "date" | "time";
  onChange: (value: string) => void;
  editable?: boolean;
}

export function DateTimePickerField({
  label,
  icon,
  placeholder,
  value,
  error,
  mode,
  onChange,
  editable = true,
}: DateTimePickerFieldProps) {
  const [show, setShow] = useState(false);

  // `value` is ALWAYS the wire format the backend parses (YYYY-MM-DD / HH:MM).
  // Only what the user reads is localized. Sending the display string is exactly
  // what made every scheduled delivery dispatch immediately — see
  // features/delivery/utils/pickupDateTime.
  const display = mode === "date" ? formatWireDate(value) : formatWireTime(value);

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${display || placeholder}`}
        accessibilityState={{ disabled: !editable }}
        style={[styles.pickerBox, error && styles.pickerBoxError]}
        onPress={() => editable && setShow(true)}
      >
        <MaterialIcons name={icon} size={20} color={colors.primary.DEFAULT} />
        <Text style={[styles.pickerText, !value && styles.pickerTextPlaceholder]} numberOfLines={1}>
          {display || placeholder}
        </Text>
      </Pressable>
      {error && <Text style={styles.errorText}>{error}</Text>}

      {mode === "date" ? (
        <CustomCalendar
          visible={show}
          initialDate={parseWireDate(value) ?? undefined}
          onConfirm={(date) => {
            setShow(false);
            onChange(toWireDate(date));
          }}
          onCancel={() => setShow(false)}
        />
      ) : (
        <CustomTimePicker
          visible={show}
          value={value}
          onConfirm={(time) => {
            setShow(false);
            onChange(time);
          }}
          onCancel={() => setShow(false)}
        />
      )}
    </View>
  );
}
