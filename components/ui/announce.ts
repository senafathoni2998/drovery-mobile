import { AccessibilityInfo } from 'react-native';

/**
 * Has a screen reader read `message` out loud, queued behind what it is saying.
 * react-native-web has no `announceForAccessibilityWithOptions`, so it falls back to
 * the plain call, and to nothing at all where neither exists. It never throws.
 */
export function announce(message: string): void {
  try {
    if (typeof AccessibilityInfo.announceForAccessibilityWithOptions === 'function') {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    } else if (typeof AccessibilityInfo.announceForAccessibility === 'function') {
      AccessibilityInfo.announceForAccessibility(message);
    }
  } catch {
    // An announcement is a courtesy; it must never take a screen down.
  }
}
