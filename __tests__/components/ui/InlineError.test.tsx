import React from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { InlineError } from '@/components/ui/InlineError';
import { colors } from '@/styles/common';
import { font } from '@/styles/fonts';

describe('InlineError', () => {
  let announce: jest.SpyInstance;

  beforeEach(() => {
    announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => undefined);
  });

  afterEach(() => {
    announce.mockRestore();
  });

  it('shows the message in red as one alert element labelled with it', async () => {
    await render(<InlineError testID="err" message="Fill in all card details." />);
    const row = screen.getByRole('alert', { name: 'Fill in all card details.' });
    expect(row).toBe(screen.getByTestId('err'));
    expect(row).toHaveProp('accessible', true);
    expect(screen.getByText('Fill in all card details.')).toHaveStyle({
      color: colors.error,
      fontSize: 14,
      lineHeight: 20,
    });
    expect(StyleSheet.flatten(screen.getByText('Fill in all card details.').props.style)).toMatchObject(font('600'));
  });

  it('is not a live region, which would announce twice on Android', async () => {
    await render(<InlineError testID="err" message="Oops" />);
    expect(screen.getByTestId('err').props.accessibilityLiveRegion).toBeUndefined();
  });

  it('announces the message when it appears, queued behind what is being read', async () => {
    await render(<InlineError message="Enter both a label and an address." />);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Enter both a label and an address.', { queue: true });
  });

  it('announces again when the message changes', async () => {
    const view = await render(<InlineError message="First" />);
    await view.rerender(<InlineError message="Second" />);
    expect(announce).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenLastCalledWith('Second', { queue: true });
  });

  it('does not announce again when it re-renders with the same message', async () => {
    const view = await render(<InlineError message="Same" />);
    await view.rerender(<InlineError message="Same" style={{ marginTop: 8 }} />);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it('still renders and announces through the plain call where the options call is missing, as on the web', async () => {
    const info = AccessibilityInfo as any;
    const withOptions = info.announceForAccessibilityWithOptions;
    const plainOriginal = info.announceForAccessibility;
    const plain = jest.fn();
    info.announceForAccessibilityWithOptions = undefined;
    info.announceForAccessibility = plain;
    try {
      await render(<InlineError message="No delivery found." />);
      expect(screen.getByText('No delivery found.')).toBeOnTheScreen();
      expect(plain).toHaveBeenCalledWith('No delivery found.');
    } finally {
      info.announceForAccessibilityWithOptions = withOptions;
      info.announceForAccessibility = plainOriginal;
    }
  });
});
