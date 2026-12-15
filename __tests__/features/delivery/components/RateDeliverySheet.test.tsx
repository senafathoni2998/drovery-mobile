import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { RateDeliverySheet } from '@/features/delivery/components/RateDeliverySheet';
import { useRating } from '@/features/delivery/hooks/useRating';

jest.mock('@/features/delivery/hooks/useRating', () => ({ useRating: jest.fn() }));

const submit = jest.fn();

function mockRating(state: Record<string, unknown> = {}) {
  (useRating as jest.Mock).mockReturnValue({
    rating: null,
    loading: false,
    submitting: false,
    error: null,
    submit,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  submit.mockResolvedValue(undefined);
  mockRating();
});

describe('RateDeliverySheet', () => {
  // What the restyle introduces
  it('shows the prompt as a header with five stars named by their value', async () => {
    await render(<RateDeliverySheet deliveryId="d-1" />);
    expect(screen.getByRole('header', { name: 'Rate your delivery' })).toBeOnTheScreen();
    expect(screen.getByText('How was your experience? Tap a star to rate.')).toBeOnTheScreen();
    for (const value of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole('button', { name: `Rate ${value} of 5` })).toBeOnTheScreen();
    }
  });

  it('marks the chosen star as selected and names the rating', async () => {
    await render(<RateDeliverySheet deliveryId="d-1" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Rate 4 of 5' }));
    expect(screen.getByRole('button', { name: 'Rate 4 of 5' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Rate 5 of 5' })).not.toBeSelected();
    expect(screen.getByText('Great')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('cannot be submitted before a star is chosen', async () => {
    await render(<RateDeliverySheet deliveryId="d-1" />);
    expect(screen.getByRole('button', { name: 'Submit rating' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Submit rating' }));
    expect(submit).not.toHaveBeenCalled();
  });

  it('submits the stars and the trimmed comment and tells the parent', async () => {
    const onRated = jest.fn();
    await render(<RateDeliverySheet deliveryId="d-1" onRated={onRated} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Rate 5 of 5' }));
    await fireEvent.changeText(screen.getByLabelText('Rating comment'), '  Quick and tidy  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Submit rating' }));
    expect(submit).toHaveBeenCalledWith({ stars: 5, comment: 'Quick and tidy' });
    expect(onRated).toHaveBeenCalledTimes(1);
  });

  it('leaves the comment out when it is blank', async () => {
    await render(<RateDeliverySheet deliveryId="d-1" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Rate 2 of 5' }));
    await fireEvent.changeText(screen.getByLabelText('Rating comment'), '   ');
    await fireEvent.press(screen.getByRole('button', { name: 'Submit rating' }));
    expect(submit).toHaveBeenCalledWith({ stars: 2, comment: undefined });
  });

  it('alerts when submitting fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    submit.mockRejectedValue(new Error('nope'));
    await render(<RateDeliverySheet deliveryId="d-1" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Rate 3 of 5' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Submit rating' }));
    expect(alert).toHaveBeenCalledWith("Couldn't submit", 'Something went wrong. Please try again.');
    alert.mockRestore();
  });

  // States the artboard omits
  it('shows a spinner and no form while the rating loads', async () => {
    mockRating({ loading: true });
    await render(<RateDeliverySheet deliveryId="d-1" />);
    expect(screen.queryByText('Rate your delivery')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Submit rating' })).toBeNull();
  });

  it('shows the error from the last attempt', async () => {
    mockRating({ error: 'Failed to submit rating' });
    await render(<RateDeliverySheet deliveryId="d-1" />);
    expect(screen.getByText('Failed to submit rating')).toBeOnTheScreen();
  });

  it('shows a rating that was already given as read-only', async () => {
    mockRating({ rating: { stars: 4, comment: 'Arrived early' } });
    await render(<RateDeliverySheet deliveryId="d-1" />);
    expect(screen.getByRole('header', { name: 'Your rating' })).toBeOnTheScreen();
    expect(screen.getByText('Great')).toBeOnTheScreen();
    expect(screen.getByText('Arrived early')).toBeOnTheScreen();
    expect(screen.getByText('Thanks for your feedback!')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Submit rating' })).toBeNull();
    expect(screen.getByLabelText('4 out of 5 stars')).toBeOnTheScreen();
  });
});
