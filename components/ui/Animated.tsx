import React, { type ComponentProps } from 'react';
import Reanimated, { useReducedMotion } from 'react-native-reanimated';

/**
 * Reanimated's `Animated.View`, except that it appears and disappears at once when the
 * phone has animations turned off.
 *
 * Reanimated mounts an entering view invisible and lets the animation reveal it. With
 * animations off that animation is a single frame, and on Android the frame can get lost,
 * which leaves the view invisible (seen with Reanimated 4.7.1, less often with 4.7.2).
 * A view without `entering` is never hidden.
 */
function AnimatedView({ entering, exiting, ...rest }: ComponentProps<typeof Reanimated.View>) {
  const animationsOff = useReducedMotion();
  return (
    <Reanimated.View
      {...rest}
      entering={animationsOff ? undefined : entering}
      exiting={animationsOff ? undefined : exiting}
    />
  );
}

export const Animated = { View: AnimatedView };
