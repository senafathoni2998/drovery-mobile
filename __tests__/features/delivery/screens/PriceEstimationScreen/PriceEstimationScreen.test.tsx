import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { PriceEstimationScreen } from '@/features/delivery/screens/PriceEstimationScreen/PriceEstimationScreen';
import { pricingApi } from '@/features/delivery/services/pricingApi';

jest.mock('@/features/delivery/services/pricingApi', () => ({
  pricingApi: { estimate: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const estimate = pricingApi.estimate as jest.Mock;

const QUOTE = {
  baseFee: 2,
  sizeFee: 16,
  weightFee: 14.25,
  typeFee: 1,
  distanceKm: 2.29,
  distanceFee: 3.43,
  total: 36.68,
};

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
});

async function pickSizeAndType() {
  await fireEvent.press(screen.getByRole('radio', { name: 'XL' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Healthcare' }));
}

describe('PriceEstimationScreen', () => {
  // What the restyle introduces
  it('opens with the artboard heading and the section headings', async () => {
    await render(<PriceEstimationScreen />);
    expect(screen.getByRole('header', { name: 'Price estimate' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Route' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Package' })).toBeOnTheScreen();
  });

  it('has a named back button that goes back', async () => {
    await render(<PriceEstimationScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('labels the route rows and the fields with the artboard wording', async () => {
    await render(<PriceEstimationScreen />);
    expect(screen.getByRole('button', { name: /^Pickup, / })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Drop-off, / })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Swap' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Package weight')).toBeOnTheScreen();
    expect(screen.getByText('kg')).toBeOnTheScreen();
    expect(screen.getByText('Choose all that apply')).toBeOnTheScreen();
  });

  it('shows the quote card and a bottom bar with the total and the main action', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    expect(await screen.findByRole('header', { name: 'Estimated price' })).toBeOnTheScreen();
    expect(screen.getByText('Base fee')).toBeOnTheScreen();
    expect(screen.getByText('Size, XL')).toBeOnTheScreen();
    expect(screen.getByText('Type surcharge')).toBeOnTheScreen();
    expect(screen.getByText('Distance, 2.29 km')).toBeOnTheScreen();
    expect(screen.getByText('Estimated total')).toBeOnTheScreen();
    expect(screen.getByText('$36.68')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Create delivery' })).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('asks the server for the quote with the chosen size and types', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    await waitFor(() =>
      expect(estimate).toHaveBeenLastCalledWith({
        packageSize: 'XL',
        packageWeight: 0,
        packageTypes: ['healthcare'],
        fromAddress: undefined,
        toAddress: undefined,
      }),
    );
  });

  it('prices a weight typed with a comma, and says which weight it priced', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    await fireEvent.changeText(screen.getByLabelText('Package weight'), '4,75');
    await waitFor(() => expect(estimate).toHaveBeenLastCalledWith(expect.objectContaining({ packageWeight: 4.75 })));
    expect(await screen.findByText('Weight, 4.75 kg')).toBeOnTheScreen();
  });

  it('keeps the price of the last weight typed when an earlier answer comes in late', async () => {
    const answers: Record<number, (quote: typeof QUOTE) => void> = {};
    estimate.mockImplementation(
      ({ packageWeight }) => new Promise((resolve) => (answers[packageWeight] = resolve)),
    );
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    const field = screen.getByLabelText('Package weight');
    await fireEvent.changeText(field, '1');
    await fireEvent.changeText(field, '1,5');
    await act(async () => answers[1.5]({ ...QUOTE, total: 13.5 }));
    await act(async () => answers[1]({ ...QUOTE, total: 12 }));
    expect(screen.getByText('$13.50')).toBeOnTheScreen();
  });

  it('carries the choices over to the create-delivery form', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    await fireEvent.changeText(screen.getByLabelText('Package weight'), '4.75');
    await waitFor(() => expect(estimate).toHaveBeenLastCalledWith(expect.objectContaining({ packageWeight: 4.75 })));
    await fireEvent.press(await screen.findByRole('button', { name: 'Create delivery' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/create-delivery',
      params: {
        from: '',
        to: '',
        packageSize: 'XL',
        packageWeight: '4.75',
        packageTypes: JSON.stringify(['healthcare']),
      },
    });
  });


  describe('a route the server will not fly', () => {
    const refusal = (reason: string, weatherHold = false) => ({
      ...QUOTE,
      serviceability: { serviceable: false, reasons: [reason], codes: ['X'], weatherHold },
    });

    it('gives the reason and neither a price nor a way to order it', async () => {
      estimate.mockResolvedValue(refusal('This route is 428 km — beyond our 50 km flight range.'));
      await render(<PriceEstimationScreen />);
      await pickSizeAndType();
      expect(await screen.findByText('This route is 428 km — beyond our 50 km flight range.')).toBeOnTheScreen();
      expect(screen.queryByText('$36.68')).not.toBeOnTheScreen();
      expect(screen.queryByRole('header', { name: 'Estimated price' })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Create delivery' })).not.toBeOnTheScreen();
      expect(screen.getByText('Choose another address to see the estimate')).toBeOnTheScreen();
    });

    it('still prices the route during bad weather, which passes', async () => {
      estimate.mockResolvedValue(refusal('A storm is grounding drones at this location right now.', true));
      await render(<PriceEstimationScreen />);
      await pickSizeAndType();
      expect(await screen.findByText('A storm is grounding drones at this location right now.')).toBeOnTheScreen();
      expect(screen.getByText('$36.68')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Create delivery' })).toBeEnabled();
    });
  });

  // States the artboard omits
  it('says so, and offers no main action, until a size and a type are chosen', async () => {
    await render(<PriceEstimationScreen />);
    expect(screen.getByText('Select a package size to see the estimate')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Create delivery' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Estimated price' })).not.toBeOnTheScreen();
  });

  it('falls back to the same empty state when the quote cannot be fetched', async () => {
    estimate.mockRejectedValue(new Error('offline'));
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    await waitFor(() => expect(estimate).toHaveBeenCalled());
    expect(screen.getByText('Select a package size to see the estimate')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Create delivery' })).not.toBeOnTheScreen();
  });
});
