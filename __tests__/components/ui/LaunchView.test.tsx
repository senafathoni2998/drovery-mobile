import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { LaunchView } from '@/components/ui/LaunchView';
import { palette } from '@/styles/common';

describe('LaunchView', () => {
  it('shows the brand name and what the app does', async () => {
    await render(<LaunchView />);
    expect(screen.getByText('Drovery')).toHaveStyle({ fontSize: 34, lineHeight: 40, color: palette.ink });
    expect(screen.getByText('Delivery by drone')).toHaveStyle({ fontSize: 16, lineHeight: 24, color: palette.inkMuted });
  });

  it('fills the screen in white', async () => {
    await render(<LaunchView testID="launch" />);
    expect(screen.getByTestId('launch')).toHaveStyle({ flex: 1, backgroundColor: palette.white });
  });

  it('tells screen readers that the app is loading', async () => {
    await render(<LaunchView />);
    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
  });
});
