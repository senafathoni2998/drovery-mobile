import React, { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/styles/common';
import { renderIcon, type IconSpec } from './icon';
import { Text } from './Text';

export type NoticeTone = 'info' | 'neutral' | 'warning' | 'error';

const TONES: Record<NoticeTone, { bg: string; fg: string; icon: string }> = {
  info: { bg: colors.mint, fg: colors.text.primary, icon: colors.primary.dark },
  neutral: { bg: colors.background, fg: colors.text.muted, icon: colors.text.muted },
  warning: { bg: colors.warningSoft, fg: colors.warning, icon: colors.warning },
  error: { bg: colors.errorSoft, fg: colors.error, icon: colors.error },
};

export type NoticeProps = {
  /** info: mint note. neutral: quiet remark. warning: amber. error: red, announced to screen readers. */
  tone?: NoticeTone;
  icon?: IconSpec;
  /** A string is set in the tone's text style; anything else is laid out as given. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** An inline note inside a card or form: a remark, a warning, an error message. */
export function Notice({ tone = 'info', icon, children, style, testID }: NoticeProps) {
  const paint = TONES[tone];
  const isError = tone === 'error';
  return (
    <View
      testID={testID}
      accessibilityRole={isError ? 'alert' : undefined}
      accessibilityLiveRegion={isError ? 'polite' : undefined}
      style={[styles.note, { backgroundColor: paint.bg }, style]}
    >
      {icon ? <View style={styles.icon}>{renderIcon(icon, paint.icon, 18)}</View> : null}
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={[styles.text, isError ? styles.textError : null, { color: paint.fg }]}>{children}</Text>
      ) : (
        <View style={styles.body}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.note,
  },
  icon: {
    paddingTop: 1,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  textError: {
    fontWeight: '600',
  },
  body: {
    flex: 1,
  },
});
