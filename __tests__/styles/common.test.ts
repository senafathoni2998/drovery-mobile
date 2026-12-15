import { STATUS_META } from '@/services/deliveryStatus';
import { StyleSheet } from 'react-native';
import {
  cardWithShadow,
  colors,
  commonStyles,
  floatingShadow,
  fontSize,
  palette,
  radius,
  selectionColors,
  textStyles,
} from '@/styles/common';

// WCAG 2.x relative luminance and contrast ratio for #RRGGBB colours.
const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('palette', () => {
  // [foreground, background]: pairs the design sets small text in.
  const textPairs: [keyof typeof palette, keyof typeof palette][] = [
    ['ink', 'white'],
    ['ink', 'ground'],
    ['ink', 'mint'],
    ['ink', 'neutral'],
    ['inkMuted', 'white'],
    ['inkMuted', 'ground'],
    ['inkMuted', 'mint'],
    ['inkMuted', 'neutral'],
    ['white', 'green'],
    ['white', 'greenDark'],
    ['white', 'red'],
    ['green', 'white'],
    ['greenDark', 'mint'],
    ['greenDark', 'white'],
    ['red', 'white'],
    ['red', 'redSoft'],
    ['amberInk', 'amberSoft'],
    ['onGreenMuted', 'greenDark'],
  ];
  it.each(textPairs)('%s text on %s reaches 4.5:1', (fg, bg) => {
    expect(contrast(palette[fg], palette[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // Borders and graphics need 3:1 against the surface they sit on.
  const graphicPairs: [keyof typeof palette, keyof typeof palette][] = [
    ['outline', 'white'],
    ['greenGraphic', 'white'],
    ['orange', 'white'],
  ];
  it.each(graphicPairs)('%s graphics on %s reach 3:1', (fg, bg) => {
    expect(contrast(palette[fg], palette[bg])).toBeGreaterThanOrEqual(3);
  });
});

describe('colors', () => {
  it('keeps the keys screens already use, pointing at the new palette', () => {
    expect(colors.background).toBe(palette.ground);
    expect(colors.white).toBe(palette.white);
    expect(colors.text.primary).toBe(palette.ink);
    expect(colors.text.secondary).toBe(palette.ink);
    expect(colors.text.muted).toBe(palette.inkMuted);
    expect(colors.text.light).toBe(palette.inkMuted);
    expect(colors.text.placeholder).toBe(palette.inkMuted);
    expect(colors.text.inverse).toBe(palette.white);
    expect(colors.primary.DEFAULT).toBe(palette.green);
    expect(colors.primary.dark).toBe(palette.greenDark);
    expect(colors.primary[50]).toBe(palette.mint);
    expect(colors.primary[700]).toBe(palette.greenDark);
    expect(colors.success).toBe(palette.green);
    expect(colors.warning).toBe(palette.amberInk);
    expect(colors.error).toBe(palette.red);
    expect(colors.border.DEFAULT).toBe(palette.hairline);
    expect(colors.border.focus).toBe(palette.outline);
    expect(colors.border.error).toBe(palette.red);
  });

  it('adds the tints the design needs', () => {
    expect(colors.mint).toBe(palette.mint);
    expect(colors.neutral).toBe(palette.neutral);
    expect(colors.outline).toBe(palette.outline);
    expect(colors.orange).toBe(palette.orange);
    expect(colors.errorSoft).toBe(palette.redSoft);
    expect(colors.warningSoft).toBe(palette.amberSoft);
    expect(colors.text.onPrimaryMuted).toBe(palette.onGreenMuted);
  });

  it('dims the page behind a sheet with half-transparent ink', () => {
    expect(colors.scrim).toBe('rgba(20, 35, 27, 0.5)');
  });

  it('carries the quiet graphic greys and greens of the artboards', () => {
    expect(palette.handle).toBe('#CBD5CF');
    expect(palette.connector).toBe('#9DB2A6');
    expect(palette.mintDeep).toBe('#C6E9D1');
    expect(palette.mintSoft).toBe('#F1FAF4');
  });
});

describe('selection', () => {
  it('fills a selected option mint with a green border and dark green text', () => {
    expect(selectionColors(true)).toEqual({
      backgroundColor: palette.mint,
      borderColor: palette.green,
      color: palette.greenDark,
    });
  });

  it('leaves the other options white with a grey outline and ink text', () => {
    expect(selectionColors(false)).toEqual({
      backgroundColor: palette.white,
      borderColor: palette.outline,
      color: palette.ink,
    });
  });
});

describe('layers that float', () => {
  it('cast the one soft shadow of the design', () => {
    expect(floatingShadow).toEqual({
      shadowColor: palette.ink,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.16,
      shadowRadius: 10,
      elevation: 4,
    });
  });

  it('shape a bottom sheet: white, 24 dp top corners, grab handle, scrim behind', () => {
    expect(StyleSheet.flatten(commonStyles.sheet)).toMatchObject({
      backgroundColor: palette.white,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingTop: 10,
      paddingHorizontal: 20,
      paddingBottom: 20,
    });
    expect(StyleSheet.flatten(commonStyles.sheetHandle)).toMatchObject({
      width: 40,
      height: 4,
      alignSelf: 'center',
      marginBottom: 14,
      backgroundColor: palette.handle,
    });
    expect(StyleSheet.flatten(commonStyles.sheetTitle)).toMatchObject({ fontSize: 19, lineHeight: 26, fontWeight: '800' });
    expect(StyleSheet.flatten(commonStyles.scrim)).toMatchObject({
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.scrim,
    });
  });
});

describe('page layout', () => {
  it('spaces cards 12 dp apart with 16 dp at the sides', () => {
    expect(StyleSheet.flatten(commonStyles.screenContent)).toMatchObject({
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 24,
      gap: 12,
    });
  });
});

describe('shape and type scale', () => {
  it('names the radii of the design', () => {
    expect(radius).toEqual({ note: 12, input: 14, tile: 16, card: 20, sheet: 24, pill: 9999 });
  });

  it('has no font size below 12', () => {
    expect(Math.min(...Object.values(fontSize))).toBe(12);
  });

  it('defines the text styles with size, line height and weight', () => {
    expect(textStyles.title).toMatchObject({ fontSize: 20, lineHeight: 26, fontWeight: '800', color: palette.ink });
    expect(textStyles.h2).toMatchObject({ fontSize: 17, lineHeight: 24, fontWeight: '800' });
    expect(textStyles.body).toMatchObject({ fontSize: 15, lineHeight: 21 });
    expect(textStyles.bodyStrong).toMatchObject({ fontSize: 15, lineHeight: 21, fontWeight: '600' });
    expect(textStyles.label).toMatchObject({ fontSize: 14, lineHeight: 20, fontWeight: '600' });
    expect(textStyles.small).toMatchObject({ fontSize: 13, lineHeight: 18, color: palette.inkMuted });
    expect(textStyles.caption).toMatchObject({ fontSize: 12, lineHeight: 16, color: palette.inkMuted });
  });

  it('draws cards flat: white, radius 20, no border and no shadow at any level', () => {
    for (const level of ['sm', 'md', 'lg'] as const) {
      expect(cardWithShadow(level)).toEqual({ backgroundColor: palette.white, borderRadius: 20 });
    }
  });
});

describe('delivery status chips', () => {
  it.each(Object.entries(STATUS_META))('%s label is readable on its chip', (_status, meta) => {
    expect(contrast(meta.color, meta.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('uses only palette colours', () => {
    const allowed = new Set<string>(Object.values(palette));
    for (const meta of Object.values(STATUS_META)) {
      expect(allowed.has(meta.color)).toBe(true);
      expect(allowed.has(meta.bg)).toBe(true);
    }
  });
});
