import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/common';

/**
 * The white bar that holds a screen's main action at the bottom edge. Its children
 * sit in a row 16 dp apart; give each `style={{ flex: 1 }}` to share the width.
 *
 * It owns the bottom safe-area inset: a screen that renders it must not add
 * `insets.bottom` of its own. Place it after the scroll view, not inside it.
 */
export function BottomBar({ style, ...rest }: ViewProps) {
  const insets = useSafeAreaInsets();
  return <View {...rest} style={[styles.bar, { paddingBottom: 16 + insets.bottom }, style]} />;
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
    backgroundColor: colors.white,
  },
});
