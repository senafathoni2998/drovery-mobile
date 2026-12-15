import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CreateDeliveryScreen } from '@/features/delivery/screens/CreateDeliveryScreen/CreateDeliveryScreen';
import { toWireDate } from '@/features/delivery/utils/pickupDateTime';

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const HOME_ADDRESS = 'Jalan Ahmad Yani 1 No. 77 RT 12 RW 13, Tanjung Duren, Jakarta';

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReset();
});

const myAddressBoxes = () => screen.getAllByRole('checkbox', { name: 'Use my address' });

async function fillTheForm() {
  await fireEvent.press(myAddressBoxes()[0]);
  await fireEvent.press(myAddressBoxes()[1]);
  await fireEvent.changeText(screen.getByLabelText('Receiver name'), 'Rina Tester');
  await fireEvent.changeText(screen.getByLabelText('Package description'), 'Aspirin');
  await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
  await fireEvent.changeText(screen.getByLabelText('Package weight'), '0.4');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Healthcare' }));
  // A date in the next month, so the time cannot be "earlier than now".
  await fireEvent.press(screen.getByRole('button', { name: /^Date, / }));
  await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
  await fireEvent.press(screen.getByText('15'));
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  await fireEvent.press(screen.getByRole('button', { name: /^Time, / }));
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
}

describe('CreateDeliveryScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the section headings and the main action', async () => {
    await render(<CreateDeliveryScreen />);
    expect(screen.getByRole('header', { name: 'New delivery' })).toBeOnTheScreen();
    for (const name of ['Route', 'Receiver', 'Package', 'Pickup time']) {
      expect(screen.getByRole('header', { name: name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Create delivery' })).toBeOnTheScreen();
  });

  it('joins the pickup to the drop-off with the shared dotted line', async () => {
    await render(<CreateDeliveryScreen />);
    expect(screen.getByTestId('route-connector', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('has a named back button that goes back', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('labels the route rows and the fields with the artboard wording', async () => {
    await render(<CreateDeliveryScreen />);
    expect(screen.getByRole('button', { name: /^Pickup, / })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Drop-off, / })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Swap' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Receiver name')).toHaveProp('placeholder', 'Enter receiver name');
    expect(screen.getByLabelText('Package description')).toBeOnTheScreen();
    expect(screen.getByLabelText('Package weight')).toBeOnTheScreen();
    expect(screen.getByText('Choose all that apply')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Date, / })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Time, / })).toBeOnTheScreen();
  });

  it('offers the four sizes as one-of-four tiles and explains the chosen one', async () => {
    await render(<CreateDeliveryScreen />);
    for (const size of ['Small', 'Medium', 'Large', 'XL']) {
      expect(screen.getByRole('radio', { name: size })).not.toBeChecked();
    }
    await fireEvent.press(screen.getByRole('radio', { name: 'Medium' }));
    expect(screen.getByRole('radio', { name: 'Medium' })).toBeChecked();
    expect(screen.getByText('Fits 30 × 20 × 15 cm and carries up to 1.5 kg.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'XL' }));
    expect(screen.getByRole('radio', { name: 'Medium' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'XL' })).toBeChecked();
  });

  it('lets several package types be chosen and unchosen', async () => {
    await render(<CreateDeliveryScreen />);
    for (const type of ['Food', 'Document', 'Fragile', 'Electronics', 'Clothing', 'Healthcare', 'Other']) {
      expect(screen.getByRole('checkbox', { name: type })).not.toBeChecked();
    }
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Food' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Fragile' }));
    expect(screen.getByRole('checkbox', { name: 'Food' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Fragile' })).toBeChecked();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Food' }));
    expect(screen.getByRole('checkbox', { name: 'Food' })).not.toBeChecked();
  });

  it('opens the date sheet and the time sheet in sentence case and closes them', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Date, / }));
    expect(screen.getByRole('header', { name: 'Select date' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('header', { name: 'Select date' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Time, / }));
    expect(screen.getByRole('header', { name: 'Select time' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('header', { name: 'Select time' })).not.toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('fills a location from the saved address and swaps the two places', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(myAddressBoxes()[0]);
    expect(screen.getByRole('button', { name: new RegExp(`^Pickup, ${HOME_ADDRESS}`) })).toBeOnTheScreen();
    expect(myAddressBoxes()[0]).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Swap' }));
    expect(screen.getByRole('button', { name: new RegExp(`^Drop-off, ${HOME_ADDRESS}`) })).toBeOnTheScreen();
    expect(myAddressBoxes()[0]).not.toBeChecked();
    expect(myAddressBoxes()[1]).toBeChecked();
  });

  it('shows what is missing when the form is sent empty, and sends nothing', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Create delivery' }));
    for (const message of [
      'Pickup location is required',
      'Destination is required',
      'Receiver name is required',
      'Package description is required',
      'Package size is required',
      'Package weight is required',
      'Select at least one package type',
      'Pickup date is required',
      'Pickup time is required',
    ]) {
      expect(await screen.findByText(message)).toBeOnTheScreen();
    }
    expect(router.push).not.toHaveBeenCalled();
  });

  it('rejects a weight over the limit of the chosen size', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
    await fireEvent.changeText(screen.getByLabelText('Package weight'), '2');
    await fireEvent(screen.getByLabelText('Package weight'), 'blur');
    expect(await screen.findByText('2 kg exceeds the 0.5 kg limit for Small packages')).toBeOnTheScreen();
  });

  it('sends the filled form to the confirmation screen', async () => {
    await render(<CreateDeliveryScreen />);
    await fillTheForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Create delivery' }));
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
    const now = new Date();
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/delivery-confirmation',
      params: {
        from: HOME_ADDRESS,
        to: HOME_ADDRESS,
        receiver: 'Rina Tester',
        packages: 'Aspirin',
        packageSize: 'Small',
        packageWeight: '0.4',
        pickupDate: toWireDate(new Date(now.getFullYear(), now.getMonth() + 1, 15)),
        // The wheel opens on its own default hour; only the wire shape matters here.
        pickupTime: expect.stringMatching(/^([01]\d|2[0-3]):00$/),
        packageTypes: JSON.stringify(['healthcare']),
      },
    });
  });

  // States the artboard omits
  it('starts from the values the price estimate passes in', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      from: 'Jl. Contoh 1',
      to: 'Jl. Contoh 2',
      packageSize: 'Large',
      packageWeight: '2.5',
      packageTypes: JSON.stringify(['fragile']),
    });
    await render(<CreateDeliveryScreen />);
    expect(screen.getByRole('button', { name: /^Pickup, Jl\. Contoh 1/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Drop-off, Jl\. Contoh 2/ })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Large' })).toBeChecked();
    expect(screen.getByLabelText('Package weight')).toHaveProp('value', '2.5');
    expect(screen.getByRole('checkbox', { name: 'Fragile' })).toBeChecked();
  });

  it('keeps the main action busy and locks the fields while the delivery is being created', async () => {
    await render(<CreateDeliveryScreen />);
    await fillTheForm();
    await fireEvent.press(screen.getByRole('button', { name: 'Create delivery' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create delivery' })).toBeDisabled());
    expect(screen.getByLabelText('Receiver name')).toHaveProp('editable', false);
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create delivery' })).toBeEnabled());
  });

  it('opens the location picker from a route row', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Pickup, / }));
    expect(screen.getByRole('header', { name: 'Pickup location' })).toBeOnTheScreen();
  });
});
