import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ConfirmationDeliveryScreen } from '@/features/delivery/screens/ConfirmationDeliveryScreen/ConfirmationDeliveryScreen';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { saveHandoffCode } from '@/features/delivery/services/handoffCodeStore';
import { pricingApi } from '@/features/delivery/services/pricingApi';
import { geoApi } from '@/features/delivery/services/geoApi';
import { promoApi } from '@/features/promo/services/promoApi';

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { create: jest.fn() } }));
jest.mock('@/features/delivery/services/handoffCodeStore', () => ({ saveHandoffCode: jest.fn() }));
jest.mock('@/features/delivery/services/pricingApi', () => ({ pricingApi: { estimate: jest.fn() } }));
jest.mock('@/features/delivery/services/geoApi', () => ({ geoApi: { geocode: jest.fn() } }));
jest.mock('@/features/promo/services/promoApi', () => ({ promoApi: { validate: jest.fn() } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const PARAMS = {
  from: 'Jl. Padjajaran Raya No. 21',
  to: 'Jl. Otto Iskandar Dinata No. 21',
  receiver: 'Moko Diska',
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

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue(PARAMS);
  (geoApi.geocode as jest.Mock).mockResolvedValue({ latitude: 3.1, longitude: 101.7 });
  (pricingApi.estimate as jest.Mock).mockResolvedValue(QUOTE);
});

async function renderPriced() {
  await render(<ConfirmationDeliveryScreen />);
  await screen.findByText('$14.53');
}

describe('ConfirmationDeliveryScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the section headings and the booking number', async () => {
    await renderPriced();
    expect(screen.getByRole('header', { name: 'Confirmation' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Details' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Promo code' })).toBeOnTheScreen();
    expect(screen.getByText(/^DRV-\d{5}$/)).toBeOnTheScreen();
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
    for (const label of ['Sender', 'Receiver', 'Pickup date', 'Packages']) {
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
    expect(screen.getByRole('button', { name: 'Deliver now' })).toBeEnabled();
  });

  // Behaviour that must survive
  it('books the delivery, keeps the handoff code and goes to the congratulations screen', async () => {
    (deliveryApi.create as jest.Mock).mockResolvedValue({
      id: 'd-1',
      trackingId: 'DRV-90001',
      estimatedPrice: 14.53,
      handoffCode: '4821',
    });
    await renderPriced();
    await fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    expect(deliveryApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        fromAddress: PARAMS.from,
        toAddress: PARAMS.to,
        receiver: 'Moko Diska',
        packages: 'Aspirin',
        packageSize: 'Medium',
        packageWeight: 0.7,
        packageTypes: ['healthcare'],
        pickupDate: '2026-12-15',
        pickupTime: '09:00',
        promoCode: undefined,
      }),
    );
    expect(saveHandoffCode).toHaveBeenCalledWith('d-1', '4821');
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/delivery-congratulations',
      params: expect.objectContaining({
        deliveryId: 'd-1',
        orderId: 'DRV-90001',
        receiver: 'Moko Diska',
        pickupTime: '09:00',
        price: '14.53',
        handoffCode: '4821',
      }),
    });
  });

  it('prices, shows and books a weight typed with a comma', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, packageWeight: '1,5' });
    (deliveryApi.create as jest.Mock).mockResolvedValue({ id: 'd-4', trackingId: 'DRV-90004', handoffCode: '' });
    await renderPriced();
    expect(pricingApi.estimate).toHaveBeenLastCalledWith(expect.objectContaining({ packageWeight: 1.5 }));
    expect(screen.getByText('Medium, 1.5 kg, Healthcare')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    expect(deliveryApi.create).toHaveBeenCalledWith(expect.objectContaining({ packageWeight: 1.5 }));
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
    (deliveryApi.create as jest.Mock).mockResolvedValue({ id: 'd-2', trackingId: 'DRV-90002', handoffCode: '' });
    await renderPriced();
    await fireEvent.changeText(screen.getByLabelText('Promo code'), 'welcome');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(promoApi.validate).toHaveBeenCalledWith('welcome', 14.53);
    expect(await screen.findByText('You save $3.00')).toBeOnTheScreen();
    expect(screen.getAllByText('$11.53')).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    expect(deliveryApi.create).toHaveBeenCalledWith(expect.objectContaining({ promoCode: 'WELCOME' }));
  });

  // States the artboard omits
  it('shows the price as loading and blocks the main action until the quote lands', async () => {
    let resolveQuote: (v: typeof QUOTE) => void = () => {};
    (pricingApi.estimate as jest.Mock).mockReturnValue(new Promise((r) => (resolveQuote = r)));
    await render(<ConfirmationDeliveryScreen />);
    expect(screen.getByText('Getting price…')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Deliver now' })).toBeDisabled();
    await act(async () => resolveQuote(QUOTE));
    expect(await screen.findByText('Total')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Deliver now' })).toBeEnabled();
  });

  it('says the price is unavailable and blocks the main action when the quote fails', async () => {
    (pricingApi.estimate as jest.Mock).mockRejectedValue(new Error('offline'));
    await render(<ConfirmationDeliveryScreen />);
    expect(await screen.findByText('Price unavailable')).toBeOnTheScreen();
    expect(screen.getByText('—')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Deliver now' })).toBeDisabled();
    expect(deliveryApi.create).not.toHaveBeenCalled();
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
        await screen.findByText('Pickup or dropoff is outside our service area. Go back and choose another address.'),
      ).toBeOnTheScreen();
      expect(screen.queryByText('$649.38')).not.toBeOnTheScreen();
      expect(screen.getByText('Not available')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Deliver now' })).toBeDisabled();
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
      expect(screen.getByText('High wind is grounding drones right now (45 kph). Please try again later.')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Deliver now' })).toBeDisabled();
    });

    it('drops the reason when a later quote says the route is fine', async () => {
      // The first quote goes out before the map has placed the addresses, the second after.
      (pricingApi.estimate as jest.Mock)
        .mockResolvedValueOnce(refusal('Pickup or dropoff is outside our service area.'))
        .mockResolvedValue({ ...QUOTE, serviceability: { serviceable: true, reasons: [], codes: [], weatherHold: false } });
      await renderPriced();
      expect(screen.queryByText(/outside our service area/)).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Deliver now' })).toBeEnabled();
    });
  });

  it('is busy while the booking is pending and does not book twice', async () => {
    let resolveCreate: (v: unknown) => void = () => {};
    (deliveryApi.create as jest.Mock).mockReturnValue(new Promise((r) => (resolveCreate = r)));
    await renderPriced();
    const press = fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Deliver now' })).toBeBusy(),
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    expect(deliveryApi.create).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveCreate({ id: 'd-3', trackingId: 'DRV-90003', handoffCode: '' });
      await press;
    });
  });

  it('shows the booking error in an alert and stays on the page', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (deliveryApi.create as jest.Mock).mockRejectedValue(new Error('Drone unavailable'));
    await renderPriced();
    await fireEvent.press(screen.getByRole('button', { name: 'Deliver now' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Error', 'Drone unavailable'));
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Deliver now' })).toBeEnabled();
    alert.mockRestore();
  });
});
