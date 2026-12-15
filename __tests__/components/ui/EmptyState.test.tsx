import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { palette } from '@/styles/common';

describe('EmptyState', () => {
  it('shows a title and a message', async () => {
    await render(
      <EmptyState
        icon="location-outline"
        title="No saved addresses"
        message="Save your frequent addresses for faster deliveries."
      />,
    );
    expect(screen.getByText('No saved addresses')).toHaveStyle({
      fontSize: 17,
      lineHeight: 24,
      textAlign: 'center',
      color: palette.ink,
    });
    expect(screen.getByText('Save your frequent addresses for faster deliveries.')).toHaveStyle({
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      color: palette.inkMuted,
    });
  });

  it('has no button unless it is given an action', async () => {
    await render(<EmptyState icon="location-outline" title="No saved addresses" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers the action when given one', async () => {
    const onAction = jest.fn();
    await render(
      <EmptyState icon="cube-outline" title="No deliveries yet" actionLabel="Send a package" onAction={onAction} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send a package' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
