import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";
import { palette } from "./palette";

export { palette };

// ==================== COLORS ====================
// Semantic names over the Hijau akrab palette (styles/palette.ts). The keys that
// existed before the redesign are kept, so older call sites recolour without edits.
export const colors = {
  // Backgrounds
  background: palette.ground,
  white: palette.white,
  /** Tint surface: icon bubbles, selected state, info notes. */
  mint: palette.mint,
  /** Neutral chip, disabled fill, info cells. */
  neutral: palette.neutral,
  /** Dimmed backdrop behind sheets and dialogs. */
  scrim: "rgba(20, 35, 27, 0.5)",

  // Text
  text: {
    primary: palette.ink,
    secondary: palette.ink,
    muted: palette.inkMuted,
    light: palette.inkMuted,
    placeholder: palette.inkMuted,
    inverse: palette.white,
    /** Small text on `primary.dark`. */
    onPrimaryMuted: palette.onGreenMuted,
  },

  // Primary (green)
  primary: {
    DEFAULT: palette.green,
    light: palette.greenGraphic,
    lighter: palette.greenGraphic,
    dark: palette.greenDark,
    50: palette.mint,
    100: palette.mintDeep,
    500: palette.greenGraphic,
    600: palette.green,
    700: palette.greenDark,
  },

  // Status. `success`, `warning`, `error` and `info` are text-safe on white.
  success: palette.green,
  warning: palette.amberInk,
  warningSoft: palette.amberSoft,
  error: palette.red,
  errorSoft: palette.redSoft,
  info: palette.greenDark,
  /** Drop-off pin and warm accents; graphics only. */
  orange: palette.orange,

  // Borders
  /** 1.5 dp control border (inputs, secondary buttons, unselected pills). */
  outline: palette.outline,
  border: {
    DEFAULT: palette.hairline,
    light: palette.neutral,
    focus: palette.outline,
    error: palette.red,
  },

  // The old teal brand gradient. Screens no longer use it; it is kept only because
  // the launcher icon and splash art (scripts/generate-assets.py) are still drawn
  // with it.
  gradient: {
    primary: ["#14B8A6", "#06B6D4"] as const,
    hero: ["#2DD4BF", "#22D3EE", "#3B82F6"] as const,
  },
} as const;

// ==================== SPACING ====================
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// ==================== BORDER RADIUS ====================
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

/** Radii by what they round. Prefer these names in new and restyled code. */
export const radius = {
  note: 12,
  input: 14,
  tile: 16,
  card: 20,
  sheet: 24,
  pill: 9999,
} as const;

// ==================== FONT SIZES ====================
// Nothing below 12: the design's smallest text is the 12/16 tab label.
export const fontSize = {
  xs: 12,
  sm: 12,
  md: 13,
  base: 14,
  lg: 15,
  xl: 16,
  "2xl": 17,
  "3xl": 20,
  "4xl": 24,
  "5xl": 28,
};

// ==================== TEXT STYLES ====================
// Size / line height / weight of the design's text roles. Spread them into a
// StyleSheet entry. The weight becomes a Figtree file in components/ui/Text.tsx.
const text = (
  size: number,
  lineHeight: number,
  fontWeight: "400" | "600" | "800",
  color: string = palette.ink,
): TextStyle => ({ fontSize: size, lineHeight, fontWeight, color });

export const textStyles = {
  /** Screen title in the header. */
  title: text(20, 26, "800"),
  /** Card and section heading. */
  h2: text(17, 24, "800"),
  body: text(15, 21, "400"),
  /** Values and emphasised body text. */
  bodyStrong: text(15, 21, "600"),
  /** Field labels. */
  label: text(14, 20, "600"),
  /** Secondary lines under a title. */
  small: text(13, 18, "400", palette.inkMuted),
  caption: text(12, 16, "600", palette.inkMuted),
};

/**
 * The only shadow in the design, for layers that float above the page: menus,
 * round buttons and cards over a map. Cards on the page do not cast one.
 */
export const floatingShadow: ViewStyle = {
  shadowColor: palette.ink,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.16,
  shadowRadius: 10,
  elevation: 4,
};

/**
 * Colours of a one-of-many option (pill, size tile, package type, calendar day):
 * selected is a mint fill with a green border and dark green text; the others are
 * white with the grey control outline. Spread `backgroundColor`/`borderColor` on
 * the box (with `borderWidth: 1.5`) and `color` on its label and icon.
 */
export const selectionColors = (selected: boolean) =>
  selected
    ? { backgroundColor: palette.mint, borderColor: palette.green, color: palette.greenDark }
    : { backgroundColor: palette.white, borderColor: palette.outline, color: palette.ink };

const flatCard: ViewStyle = {
  backgroundColor: palette.white,
  borderRadius: radius.card,
};

// ==================== COMMON STYLES ====================
export const commonStyles = StyleSheet.create({
  // Layout
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  /** `contentContainerStyle` of a page of cards: 16 dp at the sides, cards 12 dp apart. */
  screenContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },

  // Bottom sheet: `scrim` fills the Modal and pushes `sheet` to the bottom edge.
  // The sheet starts with `sheetHandle`, then `sheetTitle`. Add the bottom
  // safe-area inset to the sheet's paddingBottom where it is used.
  scrim: {
    flex: 1,
    justifyContent: "flex-end" as const,
    backgroundColor: colors.scrim,
  },

  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 10,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },

  sheetHandle: {
    alignSelf: "center" as const,
    width: 40,
    height: 4,
    marginBottom: 14,
    borderRadius: radius.pill,
    backgroundColor: palette.handle,
  },

  sheetTitle: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: "800",
    color: colors.text.primary,
  },

  // Card: a flat white surface on the grey ground. No border, no shadow.
  card: flatCard,
  cardElevated: flatCard,

  // Input
  inputWrapper: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.input,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
    gap: spacing.sm,
  },

  inputWrapperError: {
    borderColor: colors.border.error,
  },

  input: {
    flex: 1,
    fontSize: fontSize.xl,
    color: colors.text.primary,
  },

  // Buttons (pills)
  buttonPrimary: {
    minHeight: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingHorizontal: 18,
  },

  buttonSecondary: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: spacing.sm,
    minHeight: 48,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.white,
    paddingHorizontal: 18,
  },

  // Text
  textLabel: {
    ...textStyles.label,
    marginBottom: 6,
  },

  textError: {
    fontSize: fontSize.md,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.error,
    marginTop: 6,
  },

  textSmall: textStyles.small,

  textLink: {
    fontSize: fontSize.base,
    fontWeight: "700",
    color: colors.primary.dark,
  },

  // Header. The name is historical: it used to be a teal gradient and is now the
  // flat white bar. New code uses <ScreenHeader> from components/ui instead.
  gradientHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    backgroundColor: colors.white,
  },

  // Icon containers (round, 44 dp: also the minimum touch target)
  iconContainerSm: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },

  iconContainerMd: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },

  iconContainerLg: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  },
});

// ==================== HELPER FUNCTIONS ====================
export const createStyle = (base: any, ...overrides: any[]) => {
  return StyleSheet.create({
    ...base,
    ...overrides.reduce((acc, override) => ({ ...acc, ...override }), {}),
  });
};

/**
 * Card surface. The `level` argument is kept for older call sites; the design has
 * a single flat card, so every level returns the same style.
 */
export const cardWithShadow = (_level: "sm" | "md" | "lg" = "md"): ViewStyle => ({
  ...flatCard,
});

export const statusBadge = (
  status: "completed" | "canceled" | "current" | "in-progress",
) => {
  const config = {
    completed: {
      bg: colors.mint,
      color: colors.primary.dark,
      border: colors.mint,
      icon: "checkmark-circle" as const,
      label: "Completed",
    },
    canceled: {
      bg: colors.errorSoft,
      color: colors.error,
      border: colors.errorSoft,
      icon: "close-circle" as const,
      label: "Canceled",
    },
    current: {
      bg: colors.mint,
      color: colors.primary.dark,
      border: colors.mint,
      icon: "time" as const,
      label: "Current",
    },
    "in-progress": {
      bg: colors.mint,
      color: colors.primary.dark,
      border: colors.mint,
      icon: "time" as const,
      label: "In Progress",
    },
  };
  return config[status];
};
