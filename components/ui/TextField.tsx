import React, { useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type TextInput as RNTextInput,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { t } from '@/i18n';
import { colors, radius, textStyles } from '@/styles/common';
import { Text, TextInput } from './Text';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  /** Shown above the box and read out as the input's name. */
  label?: string;
  /** Shown under the box in red, in place of the hint. Empty or null means no error. */
  error?: string | null | false;
  hint?: string;
  /** Inside the box, before the text (a search icon). */
  left?: ReactNode;
  /** Inside the box, after the text (a clear button). */
  right?: ReactNode;
  /** Style of the whole field (label + box + hint): margins, flex. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Style of the outlined box. */
  boxStyle?: StyleProp<ViewStyle>;
  /** Style of the typed text. */
  style?: StyleProp<TextStyle>;
  ref?: React.Ref<RNTextInput>;
};

/**
 * A labelled text input: label, outlined 52 dp box, then a hint or an error.
 * Takes every `TextInput` prop. Without a visible `label`, pass
 * `accessibilityLabel` so the input still has a name.
 */
export function TextField({
  label,
  error,
  hint,
  left,
  right,
  containerStyle,
  boxStyle,
  style,
  onFocus,
  onBlur,
  editable,
  multiline,
  accessibilityLabel,
  ref,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const locked = editable === false;

  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.box,
          multiline ? styles.boxMultiline : null,
          right != null ? styles.boxWithRight : null,
          locked ? styles.boxLocked : null,
          focused ? styles.boxFocused : null,
          hasError ? styles.boxError : null,
          boxStyle,
        ]}
      >
        {left}
        <TextInput
          ref={ref}
          accessibilityLabel={accessibilityLabel ?? label}
          editable={editable}
          multiline={multiline}
          {...rest}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, multiline ? styles.inputMultiline : null, locked ? styles.inputLocked : null, style]}
        />
        {right}
      </View>
      {hasError ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export type PasswordFieldProps = Omit<TextFieldProps, 'secureTextEntry' | 'right'> & {
  /** Set both to drive the eye from the screen's own state; leave both out and the field keeps it. */
  visible?: boolean;
  onToggleVisible?: () => void;
};

/**
 * A `TextField` for passwords, with the eye button that shows and hides the text.
 * The eye is named after the field ("Show confirm password"), so a screen reader
 * user can tell two password fields' eyes apart.
 */
export function PasswordField({ visible, onToggleVisible, ...rest }: PasswordFieldProps) {
  const [ownVisible, setOwnVisible] = useState(false);
  const shown = visible ?? ownVisible;
  const toggle = onToggleVisible ?? (() => setOwnVisible((current) => !current));
  const fieldName = (rest.label ?? rest.accessibilityLabel ?? t('Password')).toLowerCase();

  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      {...rest}
      secureTextEntry={!shown}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${shown ? t('Hide') : t('Show')} ${fieldName}`}
          onPress={toggle}
          style={styles.eye}
        >
          <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.text.muted} />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: textStyles.label,
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: colors.outline,
    borderRadius: radius.input,
    backgroundColor: colors.white,
  },
  boxMultiline: {
    alignItems: 'flex-start',
  },
  // The right slot is usually a 44 dp button; it sits 4 dp from the edge.
  boxWithRight: {
    paddingRight: 4,
  },
  boxLocked: {
    backgroundColor: colors.background,
  },
  boxFocused: {
    borderColor: colors.primary.DEFAULT,
  },
  boxError: {
    borderColor: colors.border.error,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text.primary,
  },
  inputMultiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  inputLocked: {
    color: colors.text.muted,
  },
  hint: textStyles.small,
  error: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.error,
  },
  eye: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
