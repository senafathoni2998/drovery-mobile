/**
 * The Hijau akrab palette: every colour the app draws with.
 *
 * Pure constants with no React Native import, so non-UI modules (for example
 * services/deliveryStatus.ts) can use them. Screens normally reach these through the
 * semantic `colors` in styles/common.ts.
 *
 * Contrast rules these values were chosen for (pinned in __tests__/styles/common.test.ts):
 *  - text: `ink` and `inkMuted` on any light surface; white on `green`/`greenDark`/`red`;
 *    on `mint` use `greenDark`, never `green` (4.1:1, too low for small text).
 *  - graphics only, never small text: `greenGraphic`, `greenGlow`, `orange`, `outline`, `handle`,
 *    `connector`.
 */
export const palette = {
  /** Primary fill: buttons, switches on, active dots. White text on it reaches 4.7:1. */
  green: '#0A8537',
  /** Text and icons on mint, the active tab, links. */
  greenDark: '#0B6B30',
  /** Progress bars, route lines, status dots. */
  greenGraphic: '#17A34A',
  /** Light on a dark surface: a lit LED, the corners of an accepted QR code. Graphics only. */
  greenGlow: '#3DDC7A',
  /** Tint: icon bubbles, selected state, info notes, hero panels. */
  mint: '#E4F5EA',
  /** A step deeper than mint: a ring or edge on a mint surface. */
  mintDeep: '#C6E9D1',
  /** A step lighter than mint: a whole row that is quietly highlighted (unread). */
  mintSoft: '#F1FAF4',
  /** Primary text. */
  ink: '#14231B',
  /** Secondary text, placeholders, chevrons. */
  inkMuted: '#56655D',
  /** Screen background. */
  ground: '#F3F5F4',
  /** Neutral chip, disabled fill, info cells. */
  neutral: '#EBEFEC',
  /** 1.5 dp control borders: inputs, secondary buttons, unselected pills. */
  outline: '#7B8A82',
  /** 1 dp dividers and bar borders. */
  hairline: '#E1E7E3',
  /** Quiet "not yet" graphics: the grab handle of a sheet, rings and lines of steps still to come. */
  handle: '#CBD5CF',
  /** The dotted line that joins pickup and drop-off. */
  connector: '#9DB2A6',
  /** Drop-off pin and warm accents. */
  orange: '#E8590C',
  /** Errors and destructive actions. */
  red: '#B42318',
  redSoft: '#FDE7E4',
  /** Warnings: text and its background. */
  amberInk: '#7A4A00',
  amberSoft: '#FDEFD8',
  /** The parcel in the drone illustration. */
  parcel: '#F6B54A',
  parcelDark: '#D98E1F',
  /** Small text on `greenDark`. */
  onGreenMuted: '#D5E8DC',
  white: '#FFFFFF',
} as const;

export type PaletteColor = keyof typeof palette;
