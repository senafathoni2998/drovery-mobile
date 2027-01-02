import React from 'react';
import { KeyboardAvoidingView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type KeyboardSpaceProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Keeps what is being filled in above the keyboard, for a whole screen or a sheet. On both
 * systems: Android no longer makes the window smaller for an app that draws up to the edges.
 *
 * What is at the bottom keeps clear of the navigation bar by itself. The keyboard covers that
 * bar, so the room for it is not needed twice.
 */
export function KeyboardSpace({ children, style }: KeyboardSpaceProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={-bottom}
      style={[styles.fill, style]}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
