import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/styles/common';
import { renderIcon, type IconSpec } from './icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'onPrimary';
export type ButtonSize = 'lg' | 'md' | 'sm';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  /** primary: green fill. secondary: white with outline. text: no box. onPrimary: white pill for green surfaces. */
  variant?: ButtonVariant;
  /** lg 52 dp (main action), md 48 dp, sm 44 dp (inline actions). */
  size?: ButtonSize;
  /** Destructive: red instead of green/ink. */
  danger?: boolean;
  /** Label and icon colour, when the variant's own is not right (an ink "Edit" text button). */
  color?: string;
  /** Text variant only: no side padding, so the label lines up with the edge of the content around it. */
  flush?: boolean;
  icon?: IconSpec;
  /** Draws the icon after the label instead of before it (the arrow of a "next" button). */
  iconAfter?: boolean;
  /** Shows a spinner instead of the label and ignores presses. */
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
};

const SIZES = {
  lg: { minHeight: 52, fontSize: 16, lineHeight: 22, icon: 20, paddingHorizontal: 18 },
  md: { minHeight: 48, fontSize: 15, lineHeight: 21, icon: 18, paddingHorizontal: 18 },
  sm: { minHeight: 44, fontSize: 14, lineHeight: 20, icon: 18, paddingHorizontal: 14 },
} as const;

type Paint = { bg: string; fg: string; border?: string };

function paint(variant: ButtonVariant, danger: boolean, disabled: boolean): Paint {
  if (disabled) {
    if (variant === 'text') return { bg: 'transparent', fg: colors.text.muted };
    if (variant === 'secondary') return { bg: colors.white, fg: colors.text.muted, border: colors.border.DEFAULT };
    return { bg: colors.neutral, fg: colors.text.muted };
  }
  switch (variant) {
    case 'secondary':
      return {
        bg: colors.white,
        fg: danger ? colors.error : colors.text.primary,
        border: danger ? colors.error : colors.outline,
      };
    case 'text':
      return { bg: 'transparent', fg: danger ? colors.error : colors.primary.dark };
    case 'onPrimary':
      return { bg: colors.white, fg: danger ? colors.error : colors.primary.dark };
    default:
      return { bg: danger ? colors.error : colors.primary.DEFAULT, fg: colors.white };
  }
}

/**
 * The pill button of the design.
 *
 * Width follows the layout: in a column it fills the width, in a row it is as wide
 * as its label. Pass `style={{ flex: 1 }}` to share a row (as in a `BottomBar`), or
 * `alignSelf` to change either default.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  danger = false,
  color,
  flush = false,
  icon,
  iconAfter = false,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const dims = SIZES[size];
  const { bg, fg: ownFg, border } = paint(variant, danger, disabled);
  const fg = disabled ? ownFg : (color ?? ownFg);
  const isText = variant === 'text';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: dims.minHeight,
          paddingHorizontal: isText ? (flush ? 0 : 10) : dims.paddingHorizontal,
          gap: isText ? 6 : 8,
          backgroundColor: bg,
        },
        border ? { borderWidth: 1.5, borderColor: border } : null,
        pressed ? styles.pressed : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {iconAfter ? null : renderIcon(icon, fg, dims.icon)}
          <Text style={[styles.label, { color: fg, fontSize: dims.fontSize, lineHeight: dims.lineHeight }]}>
            {label}
          </Text>
          {iconAfter ? renderIcon(icon, fg, dims.icon) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    // Room for a label that wraps at a large font scale.
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    flexShrink: 1,
    fontWeight: '700',
    textAlign: 'center',
  },
});
