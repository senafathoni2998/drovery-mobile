import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { DetailRow, InfoCell } from '@/components/ui/DetailRow';
import { Text } from '@/components/ui/Text';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};

describe('DetailRow', () => {
  it('puts a muted label on the left and a strong value on the right', async () => {
    await render(<DetailRow label="Receiver" value="Moko Diska" />);
    expect(screen.getByText('Receiver')).toHaveStyle({ color: palette.inkMuted, fontSize: 14 });
    expect(screen.getByText('Moko Diska')).toHaveStyle({ color: palette.ink, fontSize: 14, textAlign: 'right' });
  });

  it('draws a hairline above every row but the first', async () => {
    await render(<DetailRow label="Receiver" value="Moko Diska" testID="row" />);
    expect(flat(screen.getByTestId('row'))).toMatchObject({ borderTopWidth: 1, borderTopColor: palette.hairline });
    await render(<DetailRow label="Sender" value="You" first testID="first" />);
    expect(flat(screen.getByTestId('first')).borderTopWidth ?? 0).toBe(0);
  });

  it('lets a long value wrap instead of pushing the label out', async () => {
    await render(<DetailRow label="Package" value="Aspirin (Healthcare), medium, 0.7 kg" />);
    expect(screen.getByText('Aspirin (Healthcare), medium, 0.7 kg')).toHaveStyle({ flexShrink: 1 });
  });

  it('accepts a node as its value', async () => {
    await render(<DetailRow label="Payment" value={<Text>$14.53</Text>} />);
    expect(screen.getByText('$14.53')).toBeOnTheScreen();
  });
});

describe('InfoCell', () => {
  it('stacks a small label over a strong value on a grey ground', async () => {
    await render(<InfoCell label="Weight" value="0.7 kg" testID="cell" />);
    expect(screen.getByTestId('cell')).toHaveStyle({ backgroundColor: palette.ground, borderRadius: 12 });
    expect(screen.getByText('Weight')).toHaveStyle({ fontSize: 13, color: palette.inkMuted });
    expect(screen.getByText('0.7 kg')).toHaveStyle({ fontSize: 14, color: palette.ink });
  });
});
