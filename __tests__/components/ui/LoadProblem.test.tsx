import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoadProblem } from '@/components/ui';

describe('LoadProblem', () => {
  const onRetry = jest.fn();
  beforeEach(() => onRetry.mockClear());

  it('takes the place of what could not be loaded, and says why', async () => {
    await render(<LoadProblem what="your wallet" reason="No connection" onRetry={onRetry} />);
    expect(screen.getByText("Couldn't load your wallet")).toBeOnTheScreen();
    expect(screen.getByText('No connection')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('is one line above what is still from before', async () => {
    const announce = jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => undefined);
    await render(<LoadProblem what="your wallet" reason="No connection" isStale onRetry={onRetry} />);
    const message = "Couldn't refresh your wallet. This may be out of date.";
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(announce).toHaveBeenCalledWith(message, { queue: true });
    announce.mockRestore();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
