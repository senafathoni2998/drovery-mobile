import React from 'react';
import { BackHandler, Linking, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { CongratulatoryScreen } from '@/features/delivery/screens/CongratulatoryScreen/CongratulatoryScreen';

jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { getById: jest.fn() } }));
jest.mock('@/features/delivery/services/handoffCodeStore', () => ({
  getHandoffCode: jest.fn().mockResolvedValue('482913'),
}));

const getById = deliveryApi.getById as jest.Mock;
const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn(), dismissTo: jest.fn() };

const PARAMS = {
  deliveryId: 'd-1',
  orderId: 'A3F9C1B2',
  from: 'Jl. Padjajaran Raya No. 21',
  to: 'Jl. Otto Iskandar Dinata No. 21',
  receiver: 'Moko Diska',
  pickupDate: '2026-12-15',
  pickupTime: '09:00',
  price: '14.53',
  handoffCode: '482913',
};

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue(PARAMS);
  getById.mockReturnValue(new Promise(() => undefined));
});

afterEach(() => {
  jest.useRealTimers();
  (useSafeAreaInsets as jest.Mock).mockReset();
});

describe('CongratulatoryScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the section headings and the two actions', async () => {
    await render(<CongratulatoryScreen />);
    expect(screen.getByRole('header', { name: 'Congratulations!' })).toBeOnTheScreen();
    expect(screen.getByText('Your delivery has been confirmed and is now being processed.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Handoff code' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Delivery summary' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Track delivery' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back to home' })).toBeOnTheScreen();
  });

  it('shows the booking id in the hero', async () => {
    await render(<CongratulatoryScreen />);
    expect(screen.getByText('ID A3F9C1B2')).toBeOnTheScreen();
  });

  it('summarises the route, the date, the time and the total', async () => {
    await render(<CongratulatoryScreen />);
    expect(screen.getByText('From')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Padjajaran Raya No. 21')).toBeOnTheScreen();
    expect(screen.getByText('To')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Otto Iskandar Dinata No. 21')).toBeOnTheScreen();
    expect(screen.getByText('Pickup date')).toBeOnTheScreen();
    expect(screen.getByText('Dec 15, 2026')).toBeOnTheScreen();
    expect(screen.getByText('Pickup time')).toBeOnTheScreen();
    expect(screen.getByText('09:00 AM')).toBeOnTheScreen();
    expect(screen.queryByText('Est. time')).toBeNull();
    expect(screen.getByText('Total price')).toBeOnTheScreen();
    expect(screen.getByText('$14.53')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('shows the handoff code, who to share it with and where to find it later', async () => {
    await render(<CongratulatoryScreen />);
    expect(screen.getByText('482913')).toBeOnTheScreen();
    expect(screen.getByText(/Share this with Moko Diska\./)).toBeOnTheScreen();
    expect(screen.getByText(/look it up in the delivery/)).toBeOnTheScreen();
  });

  describe('passing it on to the receiver', () => {
    const shareUrl = 'https://drovery.example.com/api/v1/t/abc';
    const openURL = jest.spyOn(Linking, 'openURL');
    beforeEach(() => openURL.mockReset().mockResolvedValue(true));

    it('has the link and the code', async () => {
      getById.mockResolvedValue({ id: 'd-1', receiver: 'Moko Diska', receiverPhone: '081234567890', shareUrl });
      await render(<CongratulatoryScreen />);
      await fireEvent.press(await screen.findByRole('button', { name: 'Send to Moko Diska on WhatsApp' }));
      expect(getById).toHaveBeenCalledWith('d-1');
      const sent = decodeURIComponent(openURL.mock.calls[0][0]);
      expect(sent).toContain(shareUrl);
      expect(sent).toContain('482913');
    });

    it('takes nothing for it from a link that opened the screen', async () => {
      (useLocalSearchParams as jest.Mock).mockReturnValue({
        ...PARAMS,
        shareUrl: 'https://evil.example',
        receiverPhone: '+1900555',
      });
      getById.mockRejectedValue(new Error('not yours'));
      await render(<CongratulatoryScreen />);
      await act(async () => undefined);
      expect(screen.queryByRole('button', { name: /WhatsApp|Share/ })).toBeNull();
      expect(screen.getByText('482913')).toBeOnTheScreen();
    });
  });

  it('Track delivery closes the flow, then opens the delivery', async () => {
    jest.useFakeTimers();
    await render(<CongratulatoryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Track delivery' }));
    expect(router.dismissAll).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
    jest.advanceTimersByTime(60);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });
  });

  it('Back to home closes the flow and opens Home, also when the order started in another tab', async () => {
    await render(<CongratulatoryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to home' }));
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
    expect(router.push).not.toHaveBeenCalled();
  });

  // States the artboard omits
  it('goes Home with the back button of the phone, and not to the form of this order', async () => {
    const listen = jest.spyOn(BackHandler, 'addEventListener');
    (useFocusEffect as jest.Mock).mockImplementationOnce((effect: () => void) => effect());
    await render(<CongratulatoryScreen />);
    const [event, onBack] = listen.mock.calls[0];
    expect(event).toBe('hardwareBackPress');
    expect((onBack as () => boolean)()).toBe(true); // handled
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
    listen.mockRestore();
  });

  it('leaves out the handoff block when the server sent no code', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ ...PARAMS, handoffCode: '' });
    await render(<CongratulatoryScreen />);
    expect(screen.queryByRole('header', { name: 'Handoff code' })).not.toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Delivery summary' })).toBeOnTheScreen();
  });

  it('falls back to dashes and a default id when the params are missing', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
    await render(<CongratulatoryScreen />);
    expect(screen.getByText('ID DRV-00000')).toBeOnTheScreen();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });

  it('clears the navigation bar at the end of the scroll', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<CongratulatoryScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('congratulations-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
