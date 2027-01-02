import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ConfirmationDeliveryScreen } from '@/features/delivery/screens/ConfirmationDeliveryScreen/ConfirmationDeliveryScreen';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { pricingApi } from '@/features/delivery/services/pricingApi';
import { geoApi } from '@/features/delivery/services/geoApi';
import { promoApi } from '@/features/promo/services/promoApi';
import { walletApi } from '@/features/wallet/services/walletApi';
import { ApiError } from '@/services/api/apiClient';

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { create: jest.fn() } }));
jest.mock('@/features/delivery/services/pricingApi', () => ({ pricingApi: { estimate: jest.fn() } }));
jest.mock('@/features/delivery/services/geoApi', () => ({ geoApi: { geocode: jest.fn() } }));
jest.mock('@/features/promo/services/promoApi', () => ({ promoApi: { validate: jest.fn() } }));
jest.mock('@/features/wallet/services/walletApi', () => ({ walletApi: { getWallet: jest.fn() } }));
let mockKeys = 0;
jest.mock('expo', () => ({ uuid: { v4: () => `key ${++mockKeys}` } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn(), dismissTo: jest.fn() };

const PARAMS = {
  from: 'Jl. Padjajaran Raya No. 21',
  to: 'Jl. Otto Iskandar Dinata No. 21',
  receiver: 'Moko Diska',
  receiverPhone: '0812 3456 7890',
  packages: 'Aspirin',
  packageSize: 'Medium',
  packageWeight: '0.7',
  pickupDate: '2026-12-15',
  pickupTime: '09:00',
  packageTypes: JSON.stringify(['healthcare']),
};

const QUOTE = {
  baseFee: 2,
  sizeFee: 6,
  weightFee: 2.1,
  typeFee: 1,
  distanceKm: 2.29,
  distanceFee: 3.43,
  total: 14.53,
};

/** What the server answers to a booking. */
const CREATED = {
  id: 'd-1',
  trackingId: 'DRV-90001',
  fromAddress: PARAMS.from,
  toAddress: PARAMS.to,
  receiver: PARAMS.receiver,
  pickupDate: '2026-12-15T00:00:00.000Z',
  pickupTime: '09:00',
  estimatedPrice: 14.53,
  handoffCode: '482913',
};

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue(PARAMS);
  (geoApi.geocode as jest.Mock).mockResolvedValue({ latitude: 3.1, longitude: 101.7 });
  (pricingApi.estimate as jest.Mock).mockResolvedValue(QUOTE);
  (walletApi.getWallet as jest.Mock).mockResolvedValue({ balance: 0 });
});

async function renderPriced() {
  await render(<ConfirmationDeliveryScreen />);
  await screen.findByText('$14.53');
}
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('ConfirmationDeliveryScreen', () => {
  // What the restyle introduces
  it('opens with the heading and the section headings, and no number of its own making', async () => {
    await renderPriced();
    expect(screen.getByRole('header', { name: 'Confirmation' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Details' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Promo code' })).toBeOnTheScreen();
    // It used to show a random one, which no delivery ever had.
    expect(screen.queryByText(/^DRV-/)).not.toBeOnTheScreen();
  });

  it('lets the floating title pill grow with larger system text', async () => {
    await renderPriced();
    const pill = StyleSheet.flatten(screen.getByRole('header', { name: 'Confirmation' }).parent!.props.style);
    expect(pill.minHeight).toBe(44);
    expect(pill.height).toBeUndefined();
  });

  it('keeps the floating title to one line', async () => {
    await renderPriced();
    expect(screen.getByRole('header', { name: 'Confirmation' })).toHaveProp('numberOfLines', 1);
  });

  it('has a named back button that goes back', async () => {
    await renderPriced();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('lists the route and the summary rows with the artboard wording', async () => {
    await renderPriced();
    expect(screen.getByText('From')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Padjajaran Raya No. 21')).toBeOnTheScreen();
    expect(screen.getByText('To')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Otto Iskandar Dinata No. 21')).toBeOnTheScreen();
    for (const label of ['Sender', 'Receiver', 'Pickup', 'Packages']) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.getByText('Dec 15, 2026, 09:00 AM')).toBeOnTheScreen();
    // Nobody knows the arrival before the booking, so the screen does not name one.
    expect(screen.queryByText(/^Est/)).not.toBeOnTheScreen();
    expect(screen.getByText('You')).toBeOnTheScreen();
    expect(screen.getByText('Moko Diska')).toBeOnTheScreen();
    expect(screen.getByText('Aspirin')).toBeOnTheScreen();
    expect(screen.getByText('Medium, 0.7 kg, Healthcare')).toBeOnTheScreen();
  });

  it('shows the total and the main action in the bottom bar', async () => {
    await renderPriced();
    expect(screen.getByText('Total')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeEnabled();
  });

  it('goes back to the form with everything filled in, from wherever it was opened', async () => {
    await renderPriced();
    await press('Edit');
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/create-delivery', params: PARAMS });
  });

  it.each([
    ['a link with half an order', { ...PARAMS, receiver: undefined }],
    ['a link with an empty list', { ...PARAMS, packageTypes: '[]' }],
    ['a link with something else', { packageTypes: '{' }],
  ])('asks to fill in what is missing in %s', async (_, params) => {
    (useLocalSearchParams as jest.Mock).mockReturnValue(params);
    await render(<ConfirmationDeliveryScreen />);
    expect(screen.getByText('This order is not complete')).toBeOnTheScreen();
    await press('Fill it in');
    expect(router.dismissTo).toHaveBeenCalledWith(expect.objectContaining({ pathname: '/create-delivery' }));
  });

  // Behaviour that must survive
  it('books the delivery and goes to the congratulations screen', async () => {
    (deliveryApi.create as jest.Mock).mockResolvedValue(CREATED);
    await renderPriced();
    await press('Schedule delivery');
    expect(deliveryApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        fromAddress: PARAMS.from,
        toAddress: PARAMS.to,
        receiver: 'Moko Diska',
        receiverPhone: '0812 3456 7890',
        packages: 'Aspirin',
        packageSize: 'Medium',
        packageWeight: 0.7,
        packageTypes: ['healthcare'],
        pickupDate: '2026-12-15',
        pickupTime: '09:00',
        promoCode: undefined,
        useCredits: undefined,
      }),
      expect.any(String),
    );
    // In the place of this screen: going back must not lead to a button that orders again.
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/delivery-congratulations',
      params: {
        deliveryId: 'd-1',
        orderId: 'DRV-90001',
        from: PARAMS.from,
        to: PARAMS.to,
        receiver: 'Moko Diska',
        pickupDate: '2026-12-15',
        pickupTime: '09:00',
        price: '14.53',
        handoffCode: '482913',
      },
    });
  });

  it('prices, shows and books a weight typed with a comma', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, packageWeight: '1,5' });
    (deliveryApi.create as jest.Mock).mockResolvedValue(CREATED);
    await renderPriced();
    expect(pricingApi.estimate).toHaveBeenLastCalledWith(expect.objectContaining({ packageWeight: 1.5 }));
    expect(screen.getByText('Medium, 1.5 kg, Healthcare')).toBeOnTheScreen();
    await press('Schedule delivery');
    expect(deliveryApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ packageWeight: 1.5 }),
      expect.any(String),
    );
  });

  it('shows the phone number of the receiver', async () => {
    await renderPriced();
    expect(screen.getByText('0812 3456 7890')).toBeOnTheScreen();
  });

  it('sends no phone number when there is none', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, receiverPhone: '' });
    (deliveryApi.create as jest.Mock).mockResolvedValue(CREATED);
    await renderPriced();
    expect(screen.queryByText("Receiver's phone")).toBeNull();
    await press('Schedule delivery');
    expect((deliveryApi.create as jest.Mock).mock.calls[0][0].receiverPhone).toBeUndefined();
  });

  describe('as soon as possible', () => {
    // 02:10 on the 16th in Jakarta, and still the 15th in UTC.
    beforeEach(() => jest.useFakeTimers({ now: new Date('2026-03-15T19:10:00Z'), advanceTimers: true }));
    afterEach(() => jest.useRealTimers());

    it('orders for the moment the button is pressed, on the clock of Jakarta', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, pickupDate: '', pickupTime: '' });
      (deliveryApi.create as jest.Mock).mockResolvedValue(CREATED);
      await renderPriced();
      expect(screen.getByText('As soon as possible')).toBeOnTheScreen();
      jest.setSystemTime(new Date('2026-03-15T19:42:00Z'));
      await press('Deliver now');
      expect(deliveryApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ pickupDate: '2026-03-16', pickupTime: '02:42' }),
        expect.any(String),
      );
    });
  });

  describe('when no answer comes', () => {
    const noAnswer = new ApiError(0, { message: 'Network error. Please check your connection.' });
    let alert: jest.SpyInstance;
    beforeEach(() => {
      jest.useFakeTimers({ advanceTimers: 100 });
      alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });
    afterEach(() => {
      jest.useRealTimers();
      alert.mockRestore();
    });
    const sentKeys = () => (deliveryApi.create as jest.Mock).mock.calls.map(([, key]) => key);

    it('sends the same order again, and shows the delivery that was made the first time', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, receiver: 'Once' });
      (deliveryApi.create as jest.Mock).mockRejectedValueOnce(noAnswer).mockResolvedValue(CREATED);
      await renderPriced();
      await press('Schedule delivery');
      await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1), { timeout: 5000 });
      expect(new Set(sentKeys()).size).toBe(1);
      expect(alert).not.toHaveBeenCalled();
    });

    it('does not say that it failed, and keeps the key for the next try', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, receiver: 'Twice' });
      (deliveryApi.create as jest.Mock)
        .mockRejectedValueOnce(noAnswer)
        .mockRejectedValueOnce(noAnswer)
        .mockResolvedValue(CREATED);
      await renderPriced();
      await press('Schedule delivery');
      await waitFor(
        () => expect(alert).toHaveBeenCalledWith('No answer', expect.stringContaining('may have gone through')),
        { timeout: 5000 },
      );
      expect(router.replace).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeEnabled());
      await press('Schedule delivery');
      await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1));
      expect(sentKeys()).toHaveLength(3);
      expect(new Set(sentKeys()).size).toBe(1);
    });
  });

  it('says so when the order that is there has another price than this page', async () => {
    // An earlier try went through without an answer. The customer then chose to keep the credits.
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (deliveryApi.create as jest.Mock).mockResolvedValue({ ...CREATED, estimatedPrice: 9.53 });
    await renderPriced();
    await press('Schedule delivery');
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith(
      'Your order is placed',
      'It costs $9.53, and not $14.53 as the last page said.',
    );
    alert.mockRestore();
  });

  it('forgets a promo code when the price changes', async () => {
    const storm = { serviceable: false, reasons: ['High wind.'], codes: ['X'], weatherHold: true };
    (pricingApi.estimate as jest.Mock)
      .mockResolvedValueOnce({ ...QUOTE, serviceability: storm })
      .mockResolvedValue({ ...QUOTE, total: 20 });
    (promoApi.validate as jest.Mock).mockResolvedValue({
      valid: true,
      code: 'WELCOME',
      discountAmount: 3,
      originalTotal: 14.53,
      finalTotal: 11.53,
    });
    (deliveryApi.create as jest.Mock).mockResolvedValue({ ...CREATED, estimatedPrice: 20 });
    await renderPriced();
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await press('Apply');
    await screen.findByText('You save $3.00');

    await press('Try again');
    expect(await screen.findByText('$20.00')).toBeOnTheScreen();
    expect(screen.queryByText('You save $3.00')).not.toBeOnTheScreen();
    await press('Schedule delivery');
    expect((deliveryApi.create as jest.Mock).mock.calls[0][0].promoCode).toBeUndefined();
  });

  describe('credits', () => {
    beforeEach(() => {
      (walletApi.getWallet as jest.Mock).mockResolvedValue({ balance: 5 });
      (deliveryApi.create as jest.Mock).mockResolvedValue({ ...CREATED, estimatedPrice: 9.53 });
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });
    const sent = () => (deliveryApi.create as jest.Mock).mock.calls[0][0];

    it('are taken off the price, unless the customer wants to keep them', async () => {
      await render(<ConfirmationDeliveryScreen />);
      expect(await screen.findByText('$9.53')).toBeOnTheScreen(); // in the bar at the bottom
      expect(screen.getByText('−$5.00 of the $5.00 you have')).toBeOnTheScreen();

      await fireEvent.press(screen.getByRole('switch', { name: 'Use my credits' }));
      expect(screen.queryByText('$9.53')).not.toBeOnTheScreen();
      expect(screen.getByText('You have $5.00')).toBeOnTheScreen();
      await press('Schedule delivery');
      expect(sent().useCredits).toBeUndefined();
    });

    it('are sent along', async () => {
      await render(<ConfirmationDeliveryScreen />);
      await screen.findByText('$9.53');
      await press('Schedule delivery');
      expect(sent().useCredits).toBe(true);
    });

    it('come after the promo code, and never take off more than is left', async () => {
      (walletApi.getWallet as jest.Mock).mockResolvedValue({ balance: 50 });
      (promoApi.validate as jest.Mock).mockResolvedValue({
        valid: true,
        code: 'WELCOME',
        discountAmount: 3,
        originalTotal: 14.53,
        finalTotal: 11.53,
      });
      await render(<ConfirmationDeliveryScreen />);
      expect(await screen.findByText('$0.00')).toBeOnTheScreen();
      await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
      await press('Apply');
      expect(await screen.findByText('−$11.53 of the $50.00 you have')).toBeOnTheScreen();
      expect(screen.getByText('−$3.00')).toBeOnTheScreen();
      expect(screen.getByText('$0.00')).toBeOnTheScreen();
    });

    it('are not mentioned when there are none, or when that is not known', async () => {
      (walletApi.getWallet as jest.Mock).mockRejectedValue(new Error('offline'));
      await renderPriced();
      expect(screen.queryByText('Use my credits')).not.toBeOnTheScreen();
    });
  });

  it('applies a promo code and sends it with the booking', async () => {
    (promoApi.validate as jest.Mock).mockResolvedValue({
      valid: true,
      code: 'WELCOME',
      discountType: 'FIXED',
      discountAmount: 3,
      originalTotal: 14.53,
      finalTotal: 11.53,
    });
    (deliveryApi.create as jest.Mock).mockResolvedValue(CREATED);
    await renderPriced();
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(promoApi.validate).toHaveBeenCalledWith('welcome', 14.53);
    expect(await screen.findByText('You save $3.00')).toBeOnTheScreen();
    expect(screen.getAllByText('$11.53')).toHaveLength(2);
    await press('Schedule delivery');
    expect(deliveryApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ promoCode: 'WELCOME' }),
      expect.any(String),
    );
  });

  // States the artboard omits
  it('shows the price as loading and blocks the main action until the quote lands', async () => {
    let resolveQuote: (v: typeof QUOTE) => void = () => {};
    (pricingApi.estimate as jest.Mock).mockReturnValue(new Promise((r) => (resolveQuote = r)));
    await render(<ConfirmationDeliveryScreen />);
    expect(screen.getByText('Getting price…')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeDisabled();
    await act(async () => resolveQuote(QUOTE));
    expect(await screen.findByText('Total')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeEnabled();
  });

  it('gives the reason when there is no price, and can ask again', async () => {
    (pricingApi.estimate as jest.Mock).mockRejectedValueOnce(new Error('Network error.'));
    await render(<ConfirmationDeliveryScreen />);
    expect(await screen.findByText('Network error.')).toBeOnTheScreen();
    expect(screen.getByText('Price unavailable')).toBeOnTheScreen();
    expect(screen.getByText('—')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeDisabled();
    await press('Try again');
    expect(await screen.findByText('$14.53')).toBeOnTheScreen();
    expect(screen.queryByText('Network error.')).not.toBeOnTheScreen();
  });

  it.each([
    ['pickup', [null, { latitude: -6.2, longitude: 106.8 }]],
    ['drop-off', [{ latitude: -6.2, longitude: 106.8 }, null]],
  ])('names the address that cannot be found: the %s', async (which, places) => {
    (geoApi.geocode as jest.Mock).mockResolvedValueOnce(places[0]).mockResolvedValueOnce(places[1]);
    await render(<ConfirmationDeliveryScreen />);
    expect(await screen.findByText(`We can't find the ${which} address.`)).toBeOnTheScreen();
    expect(pricingApi.estimate).not.toHaveBeenCalled();
    await press('Choose another address');
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/create-delivery', params: PARAMS });
  });

  it('says it when both addresses are the same place', async () => {
    (pricingApi.estimate as jest.Mock).mockResolvedValue({ ...QUOTE, distanceKm: 0 });
    await render(<ConfirmationDeliveryScreen />);
    expect(await screen.findByText('Pickup and drop-off are the same place.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeDisabled();
  });

  describe('a route the server will not fly', () => {
    const refusal = (reason: string, weatherHold = false) => ({
      ...QUOTE,
      distanceKm: 427.7,
      total: 649.38,
      serviceability: { serviceable: false, reasons: [reason], codes: ['X'], weatherHold },
    });

    it('gives the reason instead of a price, and cannot be booked', async () => {
      (pricingApi.estimate as jest.Mock).mockResolvedValue(refusal('Pickup or dropoff is outside our service area.'));
      await render(<ConfirmationDeliveryScreen />);
      expect(
        await screen.findByText('Pickup or dropoff is outside our service area.'),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Choose another address' })).toBeOnTheScreen();
      expect(screen.queryByText('$649.38')).not.toBeOnTheScreen();
      expect(screen.getByText('Not available')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeDisabled();
      // Nor is there a total to take a promo code off.
      await fireEvent.changeText(screen.getByLabelText('Promo code'), 'WELCOME10');
      expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    });

    it('keeps the price during bad weather, but waits with the booking', async () => {
      (pricingApi.estimate as jest.Mock).mockResolvedValue({
        ...refusal('High wind is grounding drones right now (45 kph).', true),
        total: 14.53,
      });
      await renderPriced();
      expect(screen.getByText('High wind is grounding drones right now (45 kph).')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeDisabled();
    });

    it('can be booked once the weather is fine', async () => {
      (pricingApi.estimate as jest.Mock).mockResolvedValueOnce(refusal('High wind.', true));
      await render(<ConfirmationDeliveryScreen />);
      await screen.findByText('High wind.');
      await press('Try again');
      await screen.findByText('$14.53');
      expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeEnabled();
    });
  });

  it('is busy while the booking is pending and does not book twice', async () => {
    let resolveCreate: (v: unknown) => void = () => {};
    (deliveryApi.create as jest.Mock).mockReturnValue(new Promise((r) => (resolveCreate = r)));
    await renderPriced();
    const press = fireEvent.press(screen.getByRole('button', { name: 'Schedule delivery' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeBusy(),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Schedule delivery' }));
    expect(deliveryApi.create).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveCreate(CREATED);
      await press;
    });
  });

  it('shows the booking error in an alert and stays on the page', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (deliveryApi.create as jest.Mock).mockRejectedValue(new Error('Drone unavailable'));
    await renderPriced();
    await fireEvent.press(screen.getByRole('button', { name: 'Schedule delivery' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn't place the order", 'Drone unavailable'));
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Schedule delivery' })).toBeEnabled();
    alert.mockRestore();
  });
});
