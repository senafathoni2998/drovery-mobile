import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/styles/common';
import { announce } from './announce';
import { Text } from './Text';

export type InlineErrorProps = {
  message: string;
  /** Callers set their own margins here. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * A validation or lookup error shown in place, under the field it belongs to. It is
 * announced when it appears and whenever its text changes: an alert role alone is not
 * read out on either platform, and a live region would be read twice on Android.
 */
export function InlineError({ message, style, testID }: InlineErrorProps) {
  useEffect(() => {
    announce(message);
  }, [message]);

  return (
    <View testID={testID} accessible accessibilityRole="alert" accessibilityLabel={message} style={[styles.row, style]}>
      <Ionicons name="warning-outline" size={18} color={colors.error} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.error,
  },
});
