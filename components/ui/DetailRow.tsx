import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, textStyles } from '@/styles/common';
import { Text } from './Text';

export type DetailRowProps = {
  label: string;
  /** A string is set strong and right-aligned; anything else is placed as given. */
  value: ReactNode;
  /** The first row of a list has no line above it. */
  first?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** One line of a summary: muted label on the left, value on the right ("Receiver … Moko Diska"). */
export function DetailRow({ label, value, first, style, testID }: DetailRowProps) {
  return (
    <View testID={testID} style={[styles.row, first ? null : styles.divider, style]}>
      <Text style={styles.label}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={styles.value}>{value}</Text>
      ) : (
        <View style={styles.valueBox}>{value}</View>
      )}
    </View>
  );
}

export type InfoCellProps = {
  label: string;
  value: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** A small grey tile with a label over a value, for facts shown side by side (size, weight). */
export function InfoCell({ label, value, style, testID }: InfoCellProps) {
  return (
    <View testID={testID} style={[styles.cell, style]}>
      <Text style={styles.cellLabel}>{label}</Text>
      <Text style={styles.cellValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
  label: {
    flexShrink: 0,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text.muted,
  },
  value: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'right',
    color: colors.text.primary,
  },
  valueBox: {
    flexShrink: 1,
    alignItems: 'flex-end',
  },
  cell: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.note,
    backgroundColor: colors.background,
  },
  cellLabel: textStyles.small,
  cellValue: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
});
