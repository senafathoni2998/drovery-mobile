import React from 'react';
import { StyleSheet, type TextInput as RNTextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { colors } from '@/styles/common';

const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style) ?? {};

describe('Text', () => {
  it('uses the regular Figtree file when no weight is set', async () => {
    await render(<Text testID="t">Hello</Text>);
    expect(styleOf('t').fontFamily).toBe('Figtree_400Regular');
  });

  it('picks the file for the weight and neutralises fontWeight', async () => {
    await render(
      <Text testID="t" style={[{ fontSize: 15 }, { fontWeight: '700' }]}>
        Hello
      </Text>,
    );
    expect(styleOf('t')).toMatchObject({ fontFamily: 'Figtree_700Bold', fontWeight: 'normal', fontSize: 15 });
  });

  it('leaves an explicit font family alone', async () => {
    await render(
      <Text testID="t" style={{ fontFamily: 'monospace', fontWeight: '700' }}>
        A3F9C1B2
      </Text>,
    );
    expect(styleOf('t')).toMatchObject({ fontFamily: 'monospace', fontWeight: '700' });
  });

  it('lets nested text without a weight inherit from its parent', async () => {
    await render(
      <Text style={{ fontWeight: '700' }}>
        Total <Text testID="inner" style={{ color: 'red' }}>$14.53</Text>
      </Text>,
    );
    expect(styleOf('inner').fontFamily).toBeUndefined();
    expect(styleOf('inner').fontWeight).toBeUndefined();
  });

  it('gives nested text its own file when it sets a weight', async () => {
    await render(
      <Text>
        Arrives <Text testID="inner" style={{ fontWeight: '600' }}>11:00 AM</Text>
      </Text>,
    );
    expect(styleOf('inner')).toMatchObject({ fontFamily: 'Figtree_600SemiBold', fontWeight: 'normal' });
  });
});

describe('TextInput', () => {
  it('uses the Figtree file for its weight and defaults to ink text', async () => {
    await render(<TextInput testID="i" style={{ fontWeight: '600' }} />);
    expect(styleOf('i')).toMatchObject({
      fontFamily: 'Figtree_600SemiBold',
      fontWeight: 'normal',
      color: colors.text.primary,
    });
  });

  it("lets the caller's colour win over the default", async () => {
    await render(<TextInput testID="i" style={{ color: '#123456' }} />);
    expect(styleOf('i').color).toBe('#123456');
  });

  it('defaults the placeholder to the muted text colour', async () => {
    await render(<TextInput testID="i" placeholder="Search" />);
    expect(screen.getByTestId('i').props.placeholderTextColor).toBe(colors.text.placeholder);
  });

  it('forwards its ref to the native input', async () => {
    const ref = React.createRef<RNTextInput>();
    await render(<TextInput ref={ref} testID="i" />);
    expect(ref.current).not.toBeNull();
    expect(typeof ref.current?.focus).toBe('function');
  });
});
