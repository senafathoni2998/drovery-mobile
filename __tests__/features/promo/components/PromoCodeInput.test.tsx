import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { PromoCodeInput } from '@/features/promo/components/PromoCodeInput';
import { promoApi } from '@/features/promo/services/promoApi';

jest.mock('@/features/promo/services/promoApi', () => ({ promoApi: { validate: jest.fn() } }));

const validate = promoApi.validate as jest.Mock;

const ACCEPTED = {
  valid: true,
  code: 'WELCOME',
  discountType: 'FIXED',
  discountAmount: 3,
  originalTotal: 20,
  finalTotal: 17,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PromoCodeInput', () => {
  // What the restyle introduces
  it('is a named field with an Apply button', async () => {
    await render(<PromoCodeInput orderTotal={20} />);
    expect(screen.getByLabelText('Promo code')).toHaveProp('placeholder', 'Promo code');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeOnTheScreen();
  });

  it('names the Remove action of an applied code', async () => {
    validate.mockResolvedValue(ACCEPTED);
    await render(<PromoCodeInput orderTotal={20} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByRole('button', { name: 'Remove' })).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('validates the typed code against the order total and reports an accepted one', async () => {
    validate.mockResolvedValue(ACCEPTED);
    const onApplied = jest.fn();
    await render(<PromoCodeInput orderTotal={20} onApplied={onApplied} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(validate).toHaveBeenCalledWith('welcome', 20);
    await waitFor(() => expect(onApplied).toHaveBeenCalledWith(ACCEPTED));
    expect(screen.getByText('WELCOME')).toBeOnTheScreen();
    expect(screen.getByText('You save $3.00')).toBeOnTheScreen();
    expect(screen.getByText('$17.00')).toBeOnTheScreen();
  });

  it('removes an applied code, clears the field and tells the parent', async () => {
    validate.mockResolvedValue(ACCEPTED);
    const onCleared = jest.fn();
    await render(<PromoCodeInput orderTotal={20} onCleared={onCleared} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Remove' }));
    expect(onCleared).toHaveBeenCalled();
    expect(screen.getByLabelText('Promo code')).toHaveProp('value', '');
  });

  // States the artboard omits
  it('keeps Apply disabled while the total is unknown or the field is empty', async () => {
    const { rerender } = await render(<PromoCodeInput orderTotal={null} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await rerender(<PromoCodeInput orderTotal={20} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), '');
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
  });

  it('shows the reason a code was rejected', async () => {
    validate.mockResolvedValue({ valid: false, reason: 'EXPIRED', message: 'This code has expired' });
    const onApplied = jest.fn();
    await render(<PromoCodeInput orderTotal={20} onApplied={onApplied} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'old');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('This code has expired')).toBeOnTheScreen();
    expect(onApplied).not.toHaveBeenCalled();
  });

  it('shows a transport error instead of an applied code', async () => {
    validate.mockRejectedValue(new Error('Network down'));
    await render(<PromoCodeInput orderTotal={20} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findByText('Network down')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeOnTheScreen();
  });

  it('blocks a second press while validating', async () => {
    let resolveIt: (v: typeof ACCEPTED) => void = () => {};
    validate.mockReturnValue(new Promise((r) => (resolveIt = r)));
    await render(<PromoCodeInput orderTotal={20} />);
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    const press = fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(screen.getByLabelText('Promo code')).toHaveProp('editable', false));
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(validate).toHaveBeenCalledTimes(1);
    await act(async () => resolveIt(ACCEPTED));
    await press;
  });
});
