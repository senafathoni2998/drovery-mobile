import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { PillTabs } from '@/components/ui/PillTabs';
import { palette } from '@/styles/common';

const flat = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style) ?? {};
const options = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
] as const;

describe('PillTabs', () => {
  it('reports the key of the pressed pill', async () => {
    const onChange = jest.fn();
    await render(<PillTabs options={options} value="all" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Unread' }));
    expect(onChange).toHaveBeenCalledWith('unread');
  });

  it('marks only the current pill as selected', async () => {
    await render(<PillTabs options={options} value="unread" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Unread' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'All' })).not.toBeSelected();
  });

  it('fills the selected pill mint with a green border and dark green label', async () => {
    await render(<PillTabs options={options} value="all" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveStyle({
      backgroundColor: palette.mint,
      borderColor: palette.green,
      borderWidth: 1.5,
    });
    expect(screen.getByText('All')).toHaveStyle({ color: palette.greenDark, fontSize: 14 });
  });

  it('leaves the other pills white with a grey outline and ink label', async () => {
    await render(<PillTabs options={options} value="all" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Unread' })).toHaveStyle({
      backgroundColor: palette.white,
      borderColor: palette.outline,
    });
    expect(screen.getByText('Unread')).toHaveStyle({ color: palette.ink });
  });

  it('makes every pill at least 44 dp tall and free to grow', async () => {
    await render(<PillTabs options={options} value="all" onChange={() => {}} />);
    const style = flat(screen.getByRole('button', { name: 'All' }));
    expect(style.minHeight).toBe(44);
    expect(style.height).toBeUndefined();
  });

  it('can scroll sideways when the pills do not fit', async () => {
    await render(<PillTabs options={options} value="all" onChange={() => {}} scroll testID="tabs" />);
    expect(screen.getByTestId('tabs')).toHaveProp('horizontal', true);
    expect(screen.getByRole('button', { name: 'Unread' })).toBeOnTheScreen();
  });

  it('shares the width equally when asked to stretch', async () => {
    await render(<PillTabs options={options} value="all" onChange={() => {}} stretch />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveStyle({ flex: 1 });
  });
});
