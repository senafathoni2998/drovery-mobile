import React from 'react';
import { AccessibilityInfo, Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PaymentMethodsScreen } from '@/features/profile/screens/PaymentMethodsScreen/PaymentMethodsScreen';
import { usePaymentMethods } from '@/features/profile/hooks/usePaymentMethods';
import { paymentApi } from '@/features/profile/services/paymentApi';
import { ENV } from '@/config/env';

jest.mock('@/features/profile/hooks/usePaymentMethods', () => ({ usePaymentMethods: jest.fn() }));
jest.mock('@/features/profile/services/paymentApi', () => ({
  paymentApi: { add: jest.fn(), setupIntent: jest.fn(), sync: jest.fn() },
}));
jest.mock('@/config/env', () => ({ ENV: { STRIPE_PUBLISHABLE_KEY: '' } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const visa = { id: 'm1', network: 'visa', last4: '4242', holderName: 'MIKA RATNA', expiry: '08/28', isDefault: true };
const master = { id: 'm2', network: 'mastercard', last4: '4242', holderName: 'MIKA RATNA', expiry: '11/27', isDefault: false };

const actions = { remove: jest.fn(), setDefault: jest.fn(), refetch: jest.fn() };

function mockMethods(state: Partial<{ data: unknown[]; loading: boolean }> = {}) {
  (usePaymentMethods as jest.Mock).mockReturnValue({ data: [visa, master], loading: false, error: null, ...actions, ...state });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  actions.remove.mockResolvedValue(undefined);
  actions.setDefault.mockResolvedValue(undefined);
  (ENV as { STRIPE_PUBLISHABLE_KEY: string }).STRIPE_PUBLISHABLE_KEY = '';
  mockMethods();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('PaymentMethodsScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, each card with its details and actions', async () => {
    await render(<PaymentMethodsScreen />);
    expect(screen.getByRole('header', { name: 'Payment methods' })).toBeOnTheScreen();
    expect(screen.getByText('Visa')).toBeOnTheScreen();
    expect(screen.getByText('Mastercard')).toBeOnTheScreen();
    expect(screen.getAllByLabelText('Card ending in 4242')).toHaveLength(2);
    expect(screen.getAllByText('Cardholder')).toHaveLength(2);
    expect(screen.getAllByText('Expires')).toHaveLength(2);
    expect(screen.getByText('11/27')).toBeOnTheScreen();
    expect(screen.getByText('Default')).toBeOnTheScreen();
    // Only the card that is not the default offers "Set as default".
    expect(screen.getAllByRole('button', { name: 'Set as default' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Add card' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('opens the add sheet with its title, labelled fields and buttons', async () => {
    await render(<PaymentMethodsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }));
    expect(screen.getByRole('header', { name: 'Add new card' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Card number')).toHaveProp('placeholder', '1234 5678 9012 3456');
    expect(screen.getByLabelText('Cardholder name')).toHaveProp('placeholder', 'Name on card');
    expect(screen.getByLabelText('Expiry')).toHaveProp('placeholder', 'MM/YY');
    expect(screen.getByLabelText('CVV')).toHaveProp('secureTextEntry', true);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeOnTheScreen();
  });

  it('shows the validation message inside the sheet instead of an alert, and announces it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => undefined);
    await render(<PaymentMethodsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }));
    await fireEvent.changeText(screen.getByLabelText('Card number'), '1234');
    const sheetButtons = screen.getAllByRole('button', { name: 'Add card' });
    await fireEvent.press(sheetButtons[sheetButtons.length - 1]);
    expect(screen.getByRole('alert', { name: 'Fill in all card details.' })).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Fill in all card details.', { queue: true });
    expect(paymentApi.add).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
    announce.mockRestore();
  });

  it('keeps a long cardholder name on one line so Expires stays on the card', async () => {
    mockMethods({ data: [{ ...visa, holderName: 'MIKA RATNA SARI WIDYANINGRUM KUSUMA PUTRI' }] });
    await render(<PaymentMethodsScreen />);
    const name = screen.getByText('MIKA RATNA SARI WIDYANINGRUM KUSUMA PUTRI');
    expect(name).toHaveProp('numberOfLines', 1);
    const column = StyleSheet.flatten(name.parent!.props.style);
    expect(column.flexShrink).toBe(1);
    expect(column.minWidth).toBe(0);
    expect(screen.getByText('Expires')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('sets a card as default', async () => {
    await render(<PaymentMethodsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Set as default' }));
    expect(actions.setDefault).toHaveBeenCalledWith('m2');
  });

  it('asks before removing and removes only after the owner confirms', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<PaymentMethodsScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(alert).toHaveBeenCalledWith('Remove Card', 'Are you sure you want to remove this card?', expect.any(Array));
    expect(actions.remove).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await buttons.find((b) => b.text === 'Remove')!.onPress!();
    expect(actions.remove).toHaveBeenCalledWith('m1');
    alert.mockRestore();
  });

  it('closes the sheet with Cancel without adding anything', async () => {
    await render(<PaymentMethodsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add card' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByText('Add new card')).not.toBeOnTheScreen());
    expect(paymentApi.add).not.toHaveBeenCalled();
  });

  it('offers card entry with Stripe only when a publishable key is configured', async () => {
    await render(<PaymentMethodsScreen />);
    expect(screen.queryByRole('button', { name: 'Add card with Stripe' })).not.toBeOnTheScreen();
    await screen.unmount();
    (ENV as { STRIPE_PUBLISHABLE_KEY: string }).STRIPE_PUBLISHABLE_KEY = 'pk_test_placeholder';
    await render(<PaymentMethodsScreen />);
    expect(screen.getByRole('button', { name: 'Add card with Stripe' })).toBeOnTheScreen();
  });

  // States the artboard omits or shows separately
  it('shows the empty state and still offers Add card', async () => {
    mockMethods({ data: [] });
    await render(<PaymentMethodsScreen />);
    expect(screen.getByText('No cards added')).toBeOnTheScreen();
    expect(screen.getByText('Add a card to pay for your deliveries.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add card' })).toBeOnTheScreen();
  });

  it('keeps the bottom bar clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<PaymentMethodsScreen />);
    const scroll = screen.getByTestId('payment-methods-scroll');
    // The bottom bar owns the inset; the list itself adds no second one.
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeLessThan(24);
  });
});
