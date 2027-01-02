import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/common';
import { EmptyState } from './EmptyState';

/**
 * Takes the place of a screen that failed while it was being drawn. Without it the whole app
 * closes, in the middle of whatever the customer was doing.
 */
export function CrashView({ onRetry }: { onRetry: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <EmptyState
        icon="alert-circle-outline"
        title="Something went wrong"
        message="This screen could not be shown. Your deliveries are not affected."
        actionLabel="Back to Home"
        onAction={onRetry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
