import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { colors, radius, textStyles } from '@/styles/common';
import { renderIcon, type IconSpec } from './icon';
import { Text } from './Text';

export type HeaderIconButtonProps = {
  icon: IconSpec;
  /** What the button does, for screen readers. */
  label: string;
  onPress: () => void;
  color?: string;
  /** Glyph size; the touch target stays 44 dp. */
  size?: number;
  disabled?: boolean;
  testID?: string;
};

/** A round 44 dp icon button for the header's right slot (and its back button). */
export function HeaderIconButton({
  icon,
  label,
  onPress,
  color = colors.text.primary,
  size = 22,
  disabled,
  testID,
}: HeaderIconButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed ? styles.iconButtonPressed : null]}
    >
      {renderIcon(icon, disabled ? colors.text.muted : color, size)}
    </Pressable>
  );
}

export type ScreenHeaderProps = {
  title: string;
  /** Defaults to `router.back()`. */
  onBack?: () => void;
  /** For screens with nowhere to go back to (tab roots). */
  hideBack?: boolean;
  backLabel?: string;
  /** Actions at the right edge, usually `HeaderIconButton`s. */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * The white bar at the top of a screen. It owns the top safe-area inset: a screen
 * that renders it must not add `insets.top` of its own.
 */
export function ScreenHeader({
  title,
  onBack,
  hideBack = false,
  backLabel = t('Go back'),
  right,
  style,
  testID,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View testID={testID} style={[styles.bar, { paddingTop: 10 + insets.top }, style]}>
      {hideBack ? null : (
        <HeaderIconButton icon="arrow-back" size={24} label={backLabel} onPress={onBack ?? (() => router.back())} />
      )}
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, hideBack ? styles.titleAlone : null]}>
        {title}
      </Text>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingBottom: 10,
    backgroundColor: colors.white,
  },
  title: {
    ...textStyles.title,
    flex: 1,
  },
  titleAlone: {
    // Without the back button the title lines up with the 16 dp page margin.
    marginLeft: 4,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonPressed: {
    backgroundColor: colors.neutral,
  },
});
