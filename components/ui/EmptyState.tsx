import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, textStyles } from '@/styles/common';
import { Button } from './Button';
import type { IconSpec } from './icon';
import { IconBubble } from './IconBubble';
import { Text } from './Text';

export type EmptyStateProps = {
  icon: IconSpec;
  /** What is missing: "No saved addresses". */
  title: string;
  /** What to do about it. */
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** What a list shows when it has nothing to list. */
export function EmptyState({ icon, title, message, actionLabel, onAction, style, testID }: EmptyStateProps) {
  return (
    <View testID={testID} style={[styles.root, style]}>
      <IconBubble icon={icon} size={64} iconSize={30} tone="neutral" />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" size="md" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: 72,
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
  title: {
    ...textStyles.h2,
    marginTop: 14,
    textAlign: 'center',
  },
  message: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.text.muted,
  },
  action: {
    marginTop: 18,
    alignSelf: 'center',
  },
});
