import React from 'react';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, selectionColors } from '@/styles/common';
import { Text } from './Text';

export type PillOption<K extends string> = { readonly key: K; readonly label: string };

export type PillTabsProps<K extends string> = {
  options: readonly PillOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Scroll sideways instead of overflowing, for a long row of pills. */
  scroll?: boolean;
  /** Share the width equally instead of hugging the labels. */
  stretch?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** One-of-many choice drawn as a row of pills (filters, address type, wallet tabs). */
export function PillTabs<K extends string>({
  options,
  value,
  onChange,
  scroll,
  stretch,
  style,
  testID,
}: PillTabsProps<K>) {
  const pills = options.map((option) => {
    const selected = option.key === value;
    const paint = selectionColors(selected);
    return (
      <Pressable
        key={option.key}
        accessibilityRole="button"
        accessibilityLabel={option.label}
        accessibilityState={{ selected }}
        onPress={() => onChange(option.key)}
        style={[
          styles.pill,
          { backgroundColor: paint.backgroundColor, borderColor: paint.borderColor },
          stretch ? styles.stretch : null,
        ]}
      >
        <Text numberOfLines={1} style={[styles.label, { color: paint.color }]}>
          {option.label}
        </Text>
      </Pressable>
    );
  });

  if (scroll) {
    return (
      <ScrollView
        testID={testID}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={[styles.scroller, style]}
        contentContainerStyle={styles.row}
      >
        {pills}
      </ScrollView>
    );
  }

  return (
    <View testID={testID} style={[styles.row, style]}>
      {pills}
    </View>
  );
}

const styles = StyleSheet.create({
  scroller: {
    flexGrow: 0,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  stretch: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
});
