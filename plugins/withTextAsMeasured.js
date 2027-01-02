const { withAndroidStyles } = require('expo/config-plugins');

// Let Android break a text at the width that React Native measured for it.
//
// Since Android 15 a text view counts the part of a letter that sticks out of its own width.
// React Native measures without it. The bold "f" of Figtree sticks out by a fraction of a
// pixel, so a text that ends in one can be too wide for the box that was made for it. Its last
// word then goes to a second line, which nobody sees: "2 kiriman aktif" read "2 kiriman".
//
// Delete this plugin once React Native measures with the bounds as well (see
// setUseBoundsForWidth in its TextLayoutManager.kt).

const TEXT_STYLE = 'DroveryText';

const put = (style, name, value, more) => {
  style.item = (style.item ?? []).filter((item) => item.$.name !== name);
  style.item.push({ $: { name, ...more }, _: value });
};

/** Add the style to the content of styles.xml. Pure, for testing. */
function breakTextAsMeasured(styles) {
  const all = styles.resources.style ?? [];
  const theme = all.find((style) => style.$.name === 'AppTheme');
  if (!theme) {
    throw new Error(
      'withTextAsMeasured: no style `AppTheme` in styles.xml. The Expo Android template has ' +
        'changed, so update plugins/withTextAsMeasured.js.',
    );
  }

  const text = { $: { name: TEXT_STYLE, parent: 'Widget.AppCompat.TextView' } };
  // The attribute is new in API 35. Older versions skip it, and have no such trouble.
  put(text, 'android:useBoundsForWidth', 'false', { 'tools:targetApi': '35' });
  put(theme, 'android:textViewStyle', `@style/${TEXT_STYLE}`);

  styles.resources.style = [...all.filter((style) => style.$.name !== TEXT_STYLE), text];
  return styles;
}

const withTextAsMeasured = (config) =>
  withAndroidStyles(config, (cfg) => {
    cfg.modResults = breakTextAsMeasured(cfg.modResults);
    return cfg;
  });

module.exports = withTextAsMeasured;
module.exports.breakTextAsMeasured = breakTextAsMeasured;
