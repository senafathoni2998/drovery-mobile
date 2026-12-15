import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthHero, BrandMark, DroneArt, DroneIcon } from '@/components/ui/DroneArt';
import { IconBubble } from '@/components/ui/IconBubble';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};
const hidden = { includeHiddenElements: true };

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('DroneArt', () => {
  it.each(['parcel', 'mail', 'lock', 'key', 'none'] as const)('draws the drone carrying %s', async (payload) => {
    await render(<DroneArt payload={payload} testID="art" />);
    expect(screen.getByTestId('art', hidden)).toBeOnTheScreen();
  });

  it('is decoration: screen readers skip it', async () => {
    await render(<DroneArt testID="art" />);
    expect(screen.queryByTestId('art')).toBeNull();
  });

  it('keeps its 8:5 proportions at any width', async () => {
    await render(<DroneArt width={80} testID="art" />);
    expect(screen.getByTestId('art', hidden)).toHaveStyle({ width: 80, height: 50 });
  });
});

describe('DroneIcon', () => {
  it('can be used wherever an icon function is accepted', async () => {
    await render(<IconBubble icon={DroneIcon} tone="green" testID="bubble" />);
    expect(screen.getByTestId('bubble', hidden)).toBeOnTheScreen();
  });
});

describe('BrandMark', () => {
  it('reads as the heading "Drovery"', async () => {
    await render(<BrandMark />);
    expect(screen.getByRole('header', { name: 'Drovery' })).toBeOnTheScreen();
    expect(screen.getByText('Drovery')).toHaveStyle({ fontSize: 22, lineHeight: 28, color: palette.ink });
  });
});

describe('AuthHero', () => {
  it('is a mint panel 224 dp tall with rounded bottom corners', async () => {
    await render(<AuthHero testID="hero" />);
    expect(flat(screen.getByTestId('hero'))).toMatchObject({
      height: 224,
      backgroundColor: palette.mint,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      overflow: 'hidden',
    });
  });

  it('extends under the status bar and keeps its content below it', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
    const onBack = jest.fn();
    await render(<AuthHero testID="hero" onBack={onBack} backLabel="Back to login" />);
    expect(flat(screen.getByTestId('hero')).height).toBe(248);
    expect(flat(screen.getByRole('button', { name: 'Back to login' })).top).toBe(40);
  });

  it('has no back button unless it is given a handler', async () => {
    await render(<AuthHero testID="hero" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('calls onBack from a 44 dp white round button', async () => {
    const onBack = jest.fn();
    await render(<AuthHero onBack={onBack} backLabel="Back to login" />);
    const button = screen.getByRole('button', { name: 'Back to login' });
    expect(button).toHaveStyle({ width: 44, height: 44, backgroundColor: palette.white });
    await fireEvent.press(button);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('takes a custom height', async () => {
    await render(<AuthHero testID="hero" height={176} />);
    expect(flat(screen.getByTestId('hero')).height).toBe(176);
  });

  it('is 288 dp tall for the login scene', async () => {
    await render(<AuthHero testID="hero" scene="login" />);
    expect(flat(screen.getByTestId('hero')).height).toBe(288);
  });

  it('shows the Drovery mark on request, below the status bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
    await render(<AuthHero brand />);
    expect(flat(screen.getByRole('header', { name: 'Drovery' }))).toMatchObject({ position: 'absolute', top: 44, left: 24 });
  });

  it('draws the done badge without breaking', async () => {
    await render(<AuthHero testID="hero" payload="mail" badge />);
    expect(screen.getByTestId('hero')).toBeOnTheScreen();
  });
});
