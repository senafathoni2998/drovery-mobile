import React from 'react';
import { StyleSheet, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar } from '@/components/ui/BottomBar';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('BottomBar', () => {
  it('is a white row with a hairline on top and 16 dp between its actions', async () => {
    await render(
      <BottomBar testID="bar">
        <View testID="action" />
      </BottomBar>,
    );
    expect(flat(screen.getByTestId('bar'))).toMatchObject({
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      paddingTop: 12,
      paddingHorizontal: 16,
      paddingBottom: 16,
      borderTopWidth: 1,
      borderTopColor: palette.hairline,
      backgroundColor: palette.white,
    });
    expect(screen.getByTestId('action')).toBeOnTheScreen();
  });

  it('adds the bottom safe-area inset to its own padding', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<BottomBar testID="bar" />);
    expect(flat(screen.getByTestId('bar')).paddingBottom).toBe(40);
  });

  it("applies the caller's style last", async () => {
    await render(<BottomBar testID="bar" style={{ flexDirection: 'column', gap: 8 }} />);
    expect(flat(screen.getByTestId('bar'))).toMatchObject({ flexDirection: 'column', gap: 8 });
  });
});
