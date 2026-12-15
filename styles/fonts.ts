/**
 * Figtree, the typeface of the Hijau akrab design.
 *
 * The font files are loaded at runtime (components/ui/useAppFonts.ts), which registers each
 * weight as its OWN family name. That has one consequence worth knowing: asking
 * Android for `fontFamily: "Figtree_400Regular"` with `fontWeight: "700"` does not
 * switch to the bold file, it smears the regular one into a fake bold. So a weight is
 * always expressed by choosing the family, and `fontWeight` is reset to "normal".
 *
 * Screens never do this by hand: `Text` and `TextInput` from "@/components/ui/Text"
 * read the `fontWeight` in a style and apply `font()` for it. Use `font()` directly
 * only where those wrappers cannot be used (for example `Animated.Text`).
 */
import type { TextStyle } from 'react-native';

export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_800ExtraBold',
} as const;

export type FontFamily = (typeof fonts)[keyof typeof fonts];

/** Anything React Native accepts as `fontWeight`. */
export type FontWeightInput = string | number | undefined;

// Only five weights ship (400-800). Lighter requests round up to regular and
// 900 rounds down to extrabold, so no request falls through to the system font.
const FAMILY_BY_WEIGHT: Record<string, FontFamily> = {
  '100': fonts.regular,
  '200': fonts.regular,
  '300': fonts.regular,
  '400': fonts.regular,
  '500': fonts.medium,
  '600': fonts.semibold,
  '700': fonts.bold,
  '800': fonts.extrabold,
  '900': fonts.extrabold,
  normal: fonts.regular,
  bold: fonts.bold,
  ultralight: fonts.regular,
  thin: fonts.regular,
  light: fonts.regular,
  regular: fonts.regular,
  condensed: fonts.regular,
  medium: fonts.medium,
  semibold: fonts.semibold,
  condensedBold: fonts.bold,
  heavy: fonts.extrabold,
  black: fonts.extrabold,
};

/** The Figtree family that renders `weight`; regular when the weight is absent or unknown. */
export function fontFamilyFor(weight?: FontWeightInput): FontFamily {
  if (weight == null) return fonts.regular;
  return FAMILY_BY_WEIGHT[String(weight)] ?? fonts.regular;
}

/** What `font()` returns: the Figtree file, or just the weight when the files are missing. */
export type FontStyle = Pick<TextStyle, 'fontFamily' | 'fontWeight'>;

// Flipped off only if loading the font files failed (see components/ui/useAppFonts.ts).
let figtreeAvailable = true;

/**
 * Tells `font()` whether the Figtree files are usable. With them missing, naming
 * the family would make Android draw every text at normal weight, so `font()` steps
 * back and lets the system font render the requested weight.
 */
export function setFigtreeAvailable(available: boolean): void {
  figtreeAvailable = available;
}

/** Style fragment for `weight`: the right family, with `fontWeight` neutralised. */
export function font(weight?: TextStyle['fontWeight']): FontStyle {
  if (!figtreeAvailable) return weight == null ? {} : { fontWeight: weight };
  return { fontFamily: fontFamilyFor(weight), fontWeight: 'normal' };
}
