import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { PriceEstimationScreen } from '@/features/delivery/screens/PriceEstimationScreen/PriceEstimationScreen';
import { pricingApi } from '@/features/delivery/services/pricingApi';

jest.mock('@/features/delivery/services/pricingApi', () => ({
  pricingApi: { estimate: jest.fn() },
}));
jest.mock('@/features/addresses/hooks/useAddressShortcuts', () => ({
  useAddressShortcuts: () => [
    { label: 'Home', address: 'Jl. Satu', icon: 'bookmark-outline' },
    { label: 'Office', address: 'Jl. Dua', icon: 'bookmark-outline' },
  ],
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

const weigh = (weight: string) => fireEvent.changeText(screen.getByLabelText('Package weight'), weight);

async function pickSizeAndType() {
  await fireEvent.press(screen.getByRole('radio', { name: 'XL' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Healthcare' }));
  await weigh('2');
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
        packageWeight: 2,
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
    await weigh('4,75');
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
    await weigh('1');
    await waitFor(() => expect(answers[1]).toBeDefined());
    await weigh('1,5');
    await waitFor(() => expect(answers[1.5]).toBeDefined());
    await act(async () => answers[1.5]({ ...QUOTE, total: 13.5 }));
    await act(async () => answers[1]({ ...QUOTE, total: 12 }));
    expect(screen.getByText('$13.50')).toBeOnTheScreen();
  });

  it('carries the choices over to the create-delivery form', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    await weigh('4.75');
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
        receiver: '',
        receiverPhone: '',
        packages: '',
        pickupDate: '',
        pickupTime: '',
      },
    });
  });

  it('asks once for what was typed, and not with every letter', async () => {
    estimate.mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    for (const text of ['1', '1.', '1.2', '1.25']) await weigh(text);
    await screen.findByText('$36.68');
    expect(estimate.mock.calls.map(([asked]) => asked.packageWeight)).toEqual([1.25]);
  });

  it('says that the distance is not in the price while there is no route', async () => {
    estimate.mockResolvedValueOnce({ ...QUOTE, distanceKm: 0, distanceFee: 0, total: 33.25 }).mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    expect(await screen.findByText('Without the distance')).toBeOnTheScreen();
    expect(screen.getByText('Choose a pickup and a drop-off to add the distance to this price.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Pickup: Home' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Drop-off: Office' }));
    expect(await screen.findByText('Estimated total')).toBeOnTheScreen();
    expect(screen.queryByText(/to add the distance/)).not.toBeOnTheScreen();
    expect(estimate).toHaveBeenLastCalledWith(
      expect.objectContaining({ fromAddress: 'Jl. Satu', toAddress: 'Jl. Dua' }),
    );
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
  it('names what is still missing, and offers no main action until then', async () => {
    await render(<PriceEstimationScreen />);
    const bar = (text: string) => expect(screen.getByText(`${text} to see the estimate`)).toBeOnTheScreen();
    bar('Select a package size');
    await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
    bar('Enter the package weight');
    await weigh('2'); // more than a small one can be
    bar('Enter the package weight');
    await weigh('0.4');
    bar('Select a package type');
    expect(screen.queryByRole('button', { name: 'Create delivery' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Estimated price' })).not.toBeOnTheScreen();
    expect(estimate).not.toHaveBeenCalled();
  });

  it('says it when the price cannot be fetched, and can ask again', async () => {
    estimate.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(QUOTE);
    await render(<PriceEstimationScreen />);
    await pickSizeAndType();
    expect(await screen.findByText('We could not get the price')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Create delivery' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('$36.68')).toBeOnTheScreen();
  });
});
