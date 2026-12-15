import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { MenuRow } from '@/components/ui/MenuRow';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};
const hidden = { includeHiddenElements: true };

describe('MenuRow', () => {
  it('is a button named by its title and subtitle that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<MenuRow icon="card-outline" title="Payment methods" subtitle="Visa ending 4242" onPress={onPress} />);
    expect(screen.getByText('Payment methods')).toHaveStyle({ fontSize: 15, lineHeight: 21, color: palette.ink });
    expect(screen.getByText('Visa ending 4242')).toHaveStyle({ fontSize: 13, lineHeight: 18, color: palette.inkMuted });
    await fireEvent.press(screen.getByRole('button', { name: /Payment methods/ }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is at least 64 dp tall and free to grow', async () => {
    await render(<MenuRow icon="card-outline" title="Payment methods" onPress={() => {}} testID="row" />);
    const style = flat(screen.getByTestId('row'));
    expect(style.minHeight).toBe(64);
    expect(style.height).toBeUndefined();
  });

  it('draws a hairline above every row but the first', async () => {
    await render(<MenuRow icon="card-outline" title="Payment methods" testID="row" />);
    expect(flat(screen.getByTestId('row'))).toMatchObject({ borderTopWidth: 1, borderTopColor: palette.hairline });
    await render(<MenuRow icon="person-outline" title="Edit profile" first testID="first" />);
    expect(flat(screen.getByTestId('first')).borderTopWidth ?? 0).toBe(0);
  });

  it('shows a chevron when it can be pressed', async () => {
    await render(<MenuRow icon="card-outline" title="Payment methods" onPress={() => {}} testID="row" />);
    expect(screen.getByTestId('row-chevron', hidden)).toBeOnTheScreen();
  });

  it('is plain content, not a button, without onPress', async () => {
    await render(<MenuRow icon="card-outline" title="Payment methods" testID="row" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByTestId('row-chevron', hidden)).toBeNull();
  });

  it('puts the right slot in place of the chevron', async () => {
    await render(
      <MenuRow icon="notifications-outline" title="Order updates" onPress={() => {}} right={<View testID="right" />} testID="row" />,
    );
    expect(screen.getByTestId('right')).toBeOnTheScreen();
    expect(screen.queryByTestId('row-chevron', hidden)).toBeNull();
  });

  it('colours a destructive row red', async () => {
    await render(<MenuRow icon="log-out-outline" title="Log out" danger onPress={() => {}} />);
    expect(screen.getByText('Log out')).toHaveStyle({ color: palette.red });
  });

  it('wraps a long title on two lines at most', async () => {
    await render(<MenuRow icon="card-outline" title="Payment methods" />);
    expect(screen.getByText('Payment methods')).toHaveProp('numberOfLines', 2);
  });
});
