import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};

describe('Card', () => {
  it('is a flat white surface with 20 dp corners and the card padding', async () => {
    await render(
      <Card testID="card">
        <Text>Route</Text>
      </Card>,
    );
    const style = flat(screen.getByTestId('card'));
    expect(style).toMatchObject({
      backgroundColor: palette.white,
      borderRadius: 20,
      paddingVertical: 18,
      paddingHorizontal: 16,
    });
    expect(style.elevation ?? 0).toBe(0);
    expect(style.shadowOpacity ?? 0).toBe(0);
    expect(style.borderWidth ?? 0).toBe(0);
    expect(screen.getByText('Route')).toBeOnTheScreen();
  });

  it("lets the caller's style override the defaults", async () => {
    await render(<Card testID="card" style={{ paddingVertical: 0, backgroundColor: palette.green }} />);
    expect(flat(screen.getByTestId('card'))).toMatchObject({ paddingVertical: 0, backgroundColor: palette.green });
  });
});
