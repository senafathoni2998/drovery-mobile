import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderIconButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};
const back = jest.fn();

beforeEach(() => {
  back.mockClear();
  (useRouter as jest.Mock).mockReturnValue({ back, push: jest.fn(), replace: jest.fn() });
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('ScreenHeader', () => {
  it('shows the title as a one-line heading', async () => {
    await render(<ScreenHeader title="Saved addresses" />);
    const title = screen.getByRole('header', { name: 'Saved addresses' });
    expect(title).toHaveProp('numberOfLines', 1);
    expect(title).toHaveStyle({ fontSize: 20, lineHeight: 26, color: palette.ink });
  });

  it('goes back in the router when no handler is given', async () => {
    await render(<ScreenHeader title="Wallet" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('calls onBack instead of the router when given', async () => {
    const onBack = jest.fn();
    await render(<ScreenHeader title="New delivery" onBack={onBack} backLabel="Back to home" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to home' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(back).not.toHaveBeenCalled();
  });

  it('has a back button at least 44 dp square', async () => {
    await render(<ScreenHeader title="Wallet" />);
    expect(screen.getByRole('button', { name: 'Go back' })).toHaveStyle({ width: 44, height: 44 });
  });

  it('hides the back button on request', async () => {
    await render(<ScreenHeader title="Delivery" hideBack />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('pads itself below the status bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 24, bottom: 0, left: 0, right: 0 });
    await render(<ScreenHeader title="Wallet" testID="header" />);
    expect(flat(screen.getByTestId('header'))).toMatchObject({
      paddingTop: 34,
      paddingBottom: 10,
      backgroundColor: palette.white,
    });
  });

  it('renders the right slot', async () => {
    await render(<ScreenHeader title="Notifications" right={<View testID="right" />} />);
    expect(screen.getByTestId('right')).toBeOnTheScreen();
  });
});

describe('HeaderIconButton', () => {
  it('is a labelled 44 dp button that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<HeaderIconButton icon="settings-outline" label="Notification settings" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Notification settings' });
    expect(button).toHaveStyle({ width: 44, height: 44 });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
