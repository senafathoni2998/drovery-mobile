import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, palette, radius } from '@/styles/common';

export type ToggleProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  /** What the switch controls; required because the switch has no text of its own. */
  accessibilityLabel: string;
  testID?: string;
};

/**
 * The on/off switch of the design (green when on). Same props as React Native's
 * `Switch`, which it replaces so both platforms draw the same control.
 */
export function Toggle({ value, onValueChange, disabled = false, accessibilityLabel, testID }: ToggleProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.target, disabled ? styles.disabled : null]}
    >
      <View
        testID={testID ? `${testID}-track` : undefined}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.track, { backgroundColor: value ? colors.primary.DEFAULT : colors.outline }]}
      >
        <View style={[styles.knob, value ? styles.knobOn : styles.knobOff]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 52 x 44: the track is 30 dp tall, the touch target is not.
  target: {
    width: 52,
    height: 44,
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  track: {
    width: 52,
    height: 30,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  knob: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    shadowColor: palette.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  knobOn: {
    left: 25,
  },
  knobOff: {
    left: 3,
  },
});
