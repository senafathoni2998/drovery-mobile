import React, { createContext, useContext } from 'react';
import {
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { colors } from '@/styles/common';
import { font } from '@/styles/fonts';

/**
 * Drop-in replacements for React Native's `Text` and `TextInput` that render in
 * Figtree. Import these everywhere instead of the React Native ones.
 *
 * A style keeps saying `fontWeight: "700"` as usual; the wrapper turns that into the
 * matching Figtree file (see styles/fonts.ts for why the weight cannot stay a weight).
 */

/** True below one of our `Text` elements, so nested text can inherit instead of resetting. */
const InsideText = createContext(false);

function withFigtree(style: StyleProp<TextStyle>, nested: boolean): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  // An explicit family (a monospace tracking code, say) is the caller's decision.
  if (flat.fontFamily) return style;
  // Nested text that sets no weight inherits its parent's file, as plain React
  // Native text would. Forcing "regular" here would un-bold part of a bold sentence.
  if (nested && flat.fontWeight == null) return style;
  return [style, font(flat.fontWeight)];
}

export function Text({ style, children, ...rest }: TextProps) {
  const nested = useContext(InsideText);
  return (
    <RNText {...rest} style={withFigtree(style, nested)}>
      <InsideText.Provider value={true}>{children}</InsideText.Provider>
    </RNText>
  );
}

type InputProps = TextInputProps & { ref?: React.Ref<RNTextInput> };

export function TextInput({ style, placeholderTextColor, ...rest }: InputProps) {
  return (
    <RNTextInput
      placeholderTextColor={placeholderTextColor ?? colors.text.placeholder}
      {...rest}
      // Ink by default: with the system in dark mode an input that sets no colour
      // would otherwise type white text into our white field.
      style={withFigtree([styles.input, style], false)}
    />
  );
}

const styles = StyleSheet.create({
  input: { color: colors.text.primary },
});
