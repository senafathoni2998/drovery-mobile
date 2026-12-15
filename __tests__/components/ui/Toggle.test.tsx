import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Toggle } from '@/components/ui/Toggle';
import { palette } from '@/styles/common';

const hidden = { includeHiddenElements: true };

describe('Toggle', () => {
  it('is a labelled switch that reports the opposite value when pressed', async () => {
    const onValueChange = jest.fn();
    await render(<Toggle value={false} onValueChange={onValueChange} accessibilityLabel="Order updates" />);
    const toggle = screen.getByRole('switch', { name: 'Order updates' });
    expect(toggle).not.toBeChecked();
    await fireEvent.press(toggle);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('is checked and green when on', async () => {
    const onValueChange = jest.fn();
    await render(<Toggle value onValueChange={onValueChange} accessibilityLabel="Order updates" testID="toggle" />);
    expect(screen.getByRole('switch')).toBeChecked();
    expect(screen.getByTestId('toggle-track', hidden)).toHaveStyle({ backgroundColor: palette.green });
    await fireEvent.press(screen.getByRole('switch'));
    expect(onValueChange).toHaveBeenCalledWith(false);
  });

  it('has a grey track when off', async () => {
    await render(<Toggle value={false} onValueChange={() => {}} accessibilityLabel="Promotions" testID="toggle" />);
    expect(screen.getByTestId('toggle-track', hidden)).toHaveStyle({
      backgroundColor: palette.outline,
      width: 52,
      height: 30,
    });
  });

  it('is at least 44 dp tall to touch', async () => {
    await render(<Toggle value={false} onValueChange={() => {}} accessibilityLabel="Promotions" />);
    expect(screen.getByRole('switch')).toHaveStyle({ width: 52, height: 44 });
  });

  it('ignores presses while disabled', async () => {
    const onValueChange = jest.fn();
    await render(<Toggle value={false} onValueChange={onValueChange} disabled accessibilityLabel="Promotions" />);
    await fireEvent.press(screen.getByRole('switch'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('switch')).toBeDisabled();
  });
});
