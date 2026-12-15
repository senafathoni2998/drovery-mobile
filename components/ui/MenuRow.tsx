import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/styles/common';
import type { IconSpec } from './icon';
import { IconBubble, type BubbleTone } from './IconBubble';
import { Text } from './Text';

export type MenuRowProps = {
  icon: IconSpec;
  title: string;
  subtitle?: string;
  /** With it the row is a button with a chevron; without it the row is plain content. */
  onPress?: () => void;
  /** The first row of a group has no line above it. */
  first?: boolean;
  /** Destructive: red title and bubble. */
  danger?: boolean;
  /** Bubble tone; defaults to mint (or red when `danger`). */
  tone?: BubbleTone;
  /** Replaces the chevron: a value, a `Toggle`, a `Chip`. */
  right?: ReactNode;
  testID?: string;
};

/** A settings-style row: icon bubble, title, optional second line, chevron. */
export function MenuRow({ icon, title, subtitle, onPress, first, danger, tone, right, testID }: MenuRowProps) {
  const content = (
    <>
      <IconBubble icon={icon} tone={tone ?? (danger ? 'danger' : 'mint')} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[styles.title, danger ? styles.danger : null]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ??
        (onPress ? (
          <View
            testID={testID ? `${testID}-chevron` : undefined}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
          </View>
        ) : null)}
    </>
  );

  if (!onPress) {
    return (
      <View testID={testID} style={[styles.row, first ? null : styles.divider]}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, first ? null : styles.divider, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border.DEFAULT,
  },
  pressed: {
    opacity: 0.6,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    color: colors.text.primary,
  },
  danger: {
    color: colors.error,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text.muted,
  },
});
