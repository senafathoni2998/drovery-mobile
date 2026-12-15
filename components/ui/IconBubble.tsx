import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/styles/common';
import { renderIcon, type IconSpec } from './icon';

export type BubbleTone = 'mint' | 'white' | 'neutral' | 'danger' | 'warning' | 'green';

/** Circle and icon colour of each tone, for the rare bubble that is drawn by hand. */
export const bubbleColors: Record<BubbleTone, { bg: string; fg: string }> = {
  mint: { bg: colors.mint, fg: colors.primary.dark },
  white: { bg: colors.white, fg: colors.primary.DEFAULT },
  neutral: { bg: colors.neutral, fg: colors.text.muted },
  danger: { bg: colors.errorSoft, fg: colors.error },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  green: { bg: colors.primary.DEFAULT, fg: colors.white },
};

export type IconBubbleProps = {
  icon?: IconSpec;
  /** Diameter. */
  size?: number;
  /** Defaults to half the diameter. */
  iconSize?: number;
  tone?: BubbleTone;
  /** Used instead of `icon` for anything that is not an icon (initials, a number). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * The round tinted holder icons sit in. It is decoration beside a label, so screen
 * readers skip it.
 */
export function IconBubble({ icon, size = 44, iconSize, tone = 'mint', children, style, testID }: IconBubbleProps) {
  const { bg, fg } = bubbleColors[tone];
  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.bubble, { width: size, height: size, backgroundColor: bg }, style]}
    >
      {icon ? renderIcon(icon, fg, iconSize ?? Math.round(size / 2)) : children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
});
