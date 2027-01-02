import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { t } from '@/i18n';
import { colors, radius } from '@/styles/common';
import { announce } from './announce';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { Text } from './Text';

export type LoadProblemProps = {
  /** What could not be loaded, as the end of a sentence: "your deliveries". */
  what: string;
  /** Why, in the words of the server or of the phone. */
  reason: string;
  /** Whether the screen still shows what it had before. */
  isStale?: boolean;
  onRetry: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Says that something could not be loaded. In the place of the content, or above it while that is
 * still from before. Without it, a lost connection looks like an empty wallet.
 */
export function LoadProblem({ what, reason, isStale = false, onRetry, style }: LoadProblemProps) {
  const message = isStale
    ? t('Couldn\'t refresh {what}. This may be out of date.', { what })
    : t('Couldn\'t load {what}', { what });
  useEffect(() => {
    announce(message);
  }, [message]);

  if (!isStale) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title={message}
        message={reason}
        actionLabel={t('Try again')}
        onAction={onRetry}
        style={style}
      />
    );
  }
  return (
    <View style={[styles.stale, style]}>
      <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
      <Text accessibilityRole="alert" style={styles.text}>
        {message}
      </Text>
      <Button label={t('Try again')} variant="text" size="sm" flush onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  stale: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: radius.note,
    backgroundColor: colors.warningSoft,
  },
  text: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    lineHeight: 20,
    color: colors.warning,
  },
});
