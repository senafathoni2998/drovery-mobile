import React from 'react';
import { Platform, StyleSheet, type ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { t } from '@/i18n';
import { colors } from '@/styles/common';
import type { IoniconName } from './icon';
import { Text } from './Text';

// The bar of the design: 6 dp above and 10 dp below a 52 dp row of items, under a
// 1 dp hairline.
const PAD_TOP = 6;
const ITEM = 52;
const PAD_BOTTOM = 10;
const BORDER = 1;

/**
 * `screenOptions` for the bottom tab navigator.
 *
 * `bottomInset` is `useSafeAreaInsets().bottom`. The navigator adds that inset by
 * itself only while `tabBarStyle` leaves height and padding alone; this bar sets
 * both, so it has to add the inset back or the labels end up under the system
 * navigation bar.
 */
export function tabBarOptions(bottomInset: number) {
  return {
    headerShown: false,
    tabBarActiveTintColor: colors.primary.dark,
    tabBarInactiveTintColor: colors.text.muted,
    tabBarStyle: {
      backgroundColor: colors.white,
      borderTopWidth: BORDER,
      borderTopColor: colors.border.DEFAULT,
      height: BORDER + PAD_TOP + ITEM + PAD_BOTTOM + bottomInset,
      paddingTop: PAD_TOP,
      paddingBottom: PAD_BOTTOM + bottomInset,
      paddingHorizontal: 12,
      elevation: 0,
      shadowOpacity: 0,
    },
    tabBarIconStyle: { width: 24, height: 24 },
    tabBarLabel: ({ focused, color, children }: TabLabelProps) => (
      <TabLabel focused={focused} color={color}>
        {children}
      </TabLabel>
    ),
  };
}

type TabLabelProps = { focused: boolean; color: ColorValue; children: string };

/** The text under a tab icon: extra bold on the current tab, semibold on the others. */
export function TabLabel({ focused, color, children }: TabLabelProps) {
  return (
    <Text numberOfLines={1} style={[styles.label, focused ? styles.labelFocused : null, { color }]}>
      {children}
    </Text>
  );
}

/**
 * What iOS VoiceOver reads for a tab: "Home, tab, 1 of 3". React Navigation builds
 * this itself, but only while `tabBarLabel` is not a function, and ours is. Android
 * announces the position on its own, so nothing is set there (as in the library).
 */
export function tabAccessibilityLabel(title: string, index: number, count: number): string | undefined {
  return Platform.OS === 'ios' ? t('{title}, tab, {index} of {count}', { title, index: index + 1, count }) : undefined;
}

/** `tabBarIcon` for an Ionicons glyph at the design's 24 dp. */
export function tabIcon(name: IoniconName) {
  function TabIcon({ color }: { color: ColorValue }) {
    return <Ionicons name={name} size={24} color={color} />;
  }
  return TabIcon;
}

const styles = StyleSheet.create({
  label: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  labelFocused: {
    fontWeight: '800',
  },
});
