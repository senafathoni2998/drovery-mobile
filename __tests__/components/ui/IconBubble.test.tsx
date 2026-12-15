import React from 'react';
import { View } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { IconBubble } from '@/components/ui/IconBubble';
import { palette } from '@/styles/common';

// The bubble is decoration next to a label, so it is hidden from screen readers
// and the queries have to ask for hidden elements.
const hidden = { includeHiddenElements: true };
const probe = ({ color, size }: { color: string; size: number }) => (
  <View testID="icon" style={{ width: size, backgroundColor: color }} />
);

describe('IconBubble', () => {
  it('is a 44 dp mint circle with a dark green 22 dp icon by default', async () => {
    await render(<IconBubble icon={probe} testID="bubble" />);
    expect(screen.getByTestId('bubble', hidden)).toHaveStyle({
      width: 44,
      height: 44,
      borderRadius: 9999,
      backgroundColor: palette.mint,
    });
    expect(screen.getByTestId('icon', hidden)).toHaveStyle({ width: 22, backgroundColor: palette.greenDark });
  });

  it.each([
    ['white', palette.white, palette.green],
    ['neutral', palette.neutral, palette.inkMuted],
    ['danger', palette.redSoft, palette.red],
    ['warning', palette.amberSoft, palette.amberInk],
    ['green', palette.green, palette.white],
  ] as const)('tone %s colours the circle and the icon', async (tone, bg, fg) => {
    await render(<IconBubble icon={probe} tone={tone} testID="bubble" />);
    expect(screen.getByTestId('bubble', hidden)).toHaveStyle({ backgroundColor: bg });
    expect(screen.getByTestId('icon', hidden)).toHaveStyle({ backgroundColor: fg });
  });

  it('scales the icon with the bubble', async () => {
    await render(<IconBubble icon={probe} size={64} testID="bubble" />);
    expect(screen.getByTestId('bubble', hidden)).toHaveStyle({ width: 64, height: 64 });
    expect(screen.getByTestId('icon', hidden)).toHaveStyle({ width: 32 });
  });

  it('takes an explicit icon size', async () => {
    await render(<IconBubble icon={probe} size={36} iconSize={20} />);
    expect(screen.getByTestId('icon', hidden)).toHaveStyle({ width: 20 });
  });

  it('renders children when no icon is given', async () => {
    await render(
      <IconBubble>
        <View testID="child" />
      </IconBubble>,
    );
    expect(screen.getByTestId('child', hidden)).toBeOnTheScreen();
  });

  it('is hidden from screen readers', async () => {
    await render(<IconBubble icon={probe} testID="bubble" />);
    expect(screen.queryByTestId('bubble')).toBeNull();
    expect(screen.getByTestId('bubble', hidden)).toBeOnTheScreen();
  });
});
