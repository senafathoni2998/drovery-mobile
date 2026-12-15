import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from '@/components/ui/Button';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};

describe('Button', () => {
  it('shows its label and calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save changes" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress while disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save changes" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Save changes' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('is busy, keeps its name and ignores presses while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save changes" onPress={onPress} loading />);
    const button = screen.getByRole('button', { name: 'Save changes' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
    expect(screen.queryByText('Save changes')).toBeNull();
  });

  it.each([
    ['lg', 52],
    ['md', 48],
    ['sm', 44],
  ] as const)('size %s is at least %d dp tall and free to grow', async (size, minHeight) => {
    await render(<Button label="Continue" size={size} />);
    const style = flat(screen.getByRole('button'));
    expect(style.minHeight).toBe(minHeight);
    expect(style.height).toBeUndefined();
  });

  it('is a large green pill with a white label by default', async () => {
    await render(<Button label="Continue" />);
    expect(screen.getByRole('button')).toHaveStyle({
      backgroundColor: palette.green,
      borderRadius: 9999,
      minHeight: 52,
    });
    expect(screen.getByText('Continue')).toHaveStyle({ color: palette.white, fontSize: 16 });
  });

  it('secondary is white with a 1.5 dp outline and an ink label', async () => {
    await render(<Button label="Back" variant="secondary" size="md" />);
    expect(screen.getByRole('button')).toHaveStyle({
      backgroundColor: palette.white,
      borderWidth: 1.5,
      borderColor: palette.outline,
    });
    expect(screen.getByText('Back')).toHaveStyle({ color: palette.ink, fontSize: 15 });
  });

  it('a destructive secondary button is outlined and labelled in red', async () => {
    await render(<Button label="Log out" variant="secondary" danger />);
    expect(screen.getByRole('button')).toHaveStyle({ borderColor: palette.red, backgroundColor: palette.white });
    expect(screen.getByText('Log out')).toHaveStyle({ color: palette.red });
  });

  it('a destructive primary button is filled red', async () => {
    await render(<Button label="Cancel delivery" danger />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: palette.red });
    expect(screen.getByText('Cancel delivery')).toHaveStyle({ color: palette.white });
  });

  it('text variant has no fill or border and a dark green label', async () => {
    await render(<Button label="Set as default" variant="text" size="sm" />);
    const style = flat(screen.getByRole('button'));
    expect(style.backgroundColor).toBe('transparent');
    expect(style.borderWidth ?? 0).toBe(0);
    expect(screen.getByText('Set as default')).toHaveStyle({ color: palette.greenDark, fontSize: 14 });
  });

  it('onPrimary is a white pill with a dark green label, for use on green', async () => {
    await render(<Button label="Track on map" variant="onPrimary" size="sm" />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: palette.white });
    expect(screen.getByText('Track on map')).toHaveStyle({ color: palette.greenDark });
  });

  it('lets the caller pick the label colour', async () => {
    await render(<Button label="Edit" variant="text" color={palette.ink} />);
    expect(screen.getByText('Edit')).toHaveStyle({ color: palette.ink });
  });

  it('text variant keeps 10 dp of side padding around its label', async () => {
    await render(<Button label="View all" variant="text" size="sm" />);
    expect(flat(screen.getByRole('button')).paddingHorizontal).toBe(10);
  });

  it('a flush text button has no side padding, so its label lines up with the content edge', async () => {
    await render(<Button label="Verify now" variant="text" size="sm" flush />);
    expect(flat(screen.getByRole('button')).paddingHorizontal).toBe(0);
  });

  it('flush does nothing to a boxed button', async () => {
    await render(<Button label="Save" size="sm" flush />);
    expect(flat(screen.getByRole('button')).paddingHorizontal).toBe(14);
  });

  it('turns neutral with a muted label when a filled button is disabled', async () => {
    await render(<Button label="Continue" disabled />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: palette.neutral });
    expect(screen.getByText('Continue')).toHaveStyle({ color: palette.inkMuted });
  });

  it('hands an icon renderer the label colour and the icon size for the button size', async () => {
    const icon = jest.fn(({ color, size }: { color: string; size: number }) => (
      <View testID="icon" style={{ width: size, backgroundColor: color }} />
    ));
    await render(<Button label="Add address" icon={icon} />);
    expect(screen.getByTestId('icon')).toHaveStyle({ width: 20, backgroundColor: palette.white });
  });

  it('uses a smaller icon in the smaller sizes', async () => {
    const icon = ({ color, size }: { color: string; size: number }) => (
      <View testID="icon" style={{ width: size, backgroundColor: color }} />
    );
    await render(<Button label="Swap" variant="secondary" size="sm" icon={icon} />);
    expect(screen.getByTestId('icon')).toHaveStyle({ width: 18, backgroundColor: palette.ink });
  });

  it('renders an icon given by name', async () => {
    await render(<Button label="Add address" icon="add" />);
    expect(screen.getByRole('button', { name: 'Add address' })).toBeOnTheScreen();
  });

  it.each([
    ['before', undefined, ['icon', 'label']],
    ['after', true, ['label', 'icon']],
  ] as const)('draws the icon %s the label when iconAfter is %s', async (_where, iconAfter, order) => {
    await render(
      <Button label="Next" icon={() => <View testID="icon" />} iconAfter={iconAfter} />,
    );
    const drawn = screen
      .getByRole('button', { name: 'Next' })
      .children.map((child) =>
        typeof child !== 'string' && child.props.testID === 'icon' ? 'icon' : 'label',
      );
    expect(drawn).toEqual(order);
  });

  it('prefers an explicit accessibility label over the visible one', async () => {
    await render(<Button label="Remove" accessibilityLabel="Remove Home address" />);
    expect(screen.getByRole('button', { name: 'Remove Home address' })).toBeOnTheScreen();
  });

  it("applies the caller's style last", async () => {
    await render(<Button label="Continue" style={{ flex: 1, marginTop: 8 }} />);
    expect(screen.getByRole('button')).toHaveStyle({ flex: 1, marginTop: 8 });
  });
});
