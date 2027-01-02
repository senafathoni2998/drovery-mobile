const appJson = require('../../app.json');
const { breakTextAsMeasured } = require('../../plugins/withTextAsMeasured');

/** The styles of a fresh prebuild, as Expo reads them from styles.xml. */
const fresh = () => ({
  resources: {
    $: { 'xmlns:tools': 'http://schemas.android.com/tools' },
    style: [
      {
        $: { name: 'AppTheme', parent: 'Theme.AppCompat.DayNight.NoActionBar' },
        item: [{ $: { name: 'colorPrimary' }, _: '@color/colorPrimary' }],
      },
    ],
  },
});

const styleOf = (styles, name) => styles.resources.style.find((style) => style.$.name === name);
const itemOf = (style, name) => style.item.find((item) => item.$.name === name)?._;

describe('breakTextAsMeasured', () => {
  it('turns off the glyph bounds for every text of the app', () => {
    const styles = breakTextAsMeasured(fresh());
    const text = itemOf(styleOf(styles, 'AppTheme'), 'android:textViewStyle');
    expect(text).toMatch(/^@style\//);

    const style = styleOf(styles, text.replace('@style/', ''));
    expect(itemOf(style, 'android:useBoundsForWidth')).toBe('false');
    // Without it every text would lose what AppCompat gives it.
    expect(style.$.parent).toBe('Widget.AppCompat.TextView');
  });

  it('keeps the theme that is there', () => {
    const theme = styleOf(breakTextAsMeasured(fresh()), 'AppTheme');
    expect(theme.$.parent).toBe('Theme.AppCompat.DayNight.NoActionBar');
    expect(itemOf(theme, 'colorPrimary')).toBe('@color/colorPrimary');
  });

  it('is idempotent', () => {
    const once = breakTextAsMeasured(fresh());
    expect(breakTextAsMeasured(structuredClone(once))).toEqual(once);
  });

  it('refuses a theme that it does not know', () => {
    expect(() => breakTextAsMeasured({ resources: { style: [] } })).toThrow('AppTheme');
  });

  it('runs on every prebuild', () => {
    expect(appJson.expo.plugins).toContain('./plugins/withTextAsMeasured');
  });
});
