import React from 'react';
import { ScrollView } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CreateDeliveryScreen } from '@/features/delivery/screens/CreateDeliveryScreen/CreateDeliveryScreen';
import { addressApi } from '@/features/addresses/services/addressApi';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/features/addresses/services/addressApi', () => ({
  addressApi: { list: jest.fn(), getRecent: jest.fn() },
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const HOME = 'Jl. Sudirman No. 5, Jakarta';
const OFFICE = 'Jl. Gatot Subroto No. 12, Jakarta';
const scrollTo = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  (useAuth as jest.Mock).mockReturnValue({ user: { address: null } });
  (addressApi.list as jest.Mock).mockResolvedValue([
    { label: 'Home', address: HOME },
    { label: 'Office', address: OFFICE },
  ]);
  (addressApi.getRecent as jest.Mock).mockResolvedValue([]);
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReset();
});

/** One of the addresses offered under a field. */
const shortcut = (name: string) => screen.findByRole('button', { name });
const press = async (role: 'button' | 'radio' | 'checkbox', name: string | RegExp) =>
  fireEvent.press(screen.getByRole(role, { name }));
const later = () => press('radio', /^Later/);

async function fillTheForm() {
  await fireEvent.press(await shortcut('Pickup: Home'));
  await fireEvent.press(await shortcut('Drop-off: Office'));
  await fireEvent.changeText(screen.getByLabelText('Receiver name'), 'Rina Tester');
  await fireEvent.changeText(screen.getByLabelText('Package description'), 'Aspirin');
  await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
  await fireEvent.changeText(screen.getByLabelText('Package weight'), '0.4');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Healthcare' }));
}
const FILLED = {
  from: HOME,
  to: OFFICE,
  receiver: 'Rina Tester',
  receiverPhone: '',
  packages: 'Aspirin',
  packageSize: 'Small',
  packageWeight: '0.4',
  packageTypes: JSON.stringify(['healthcare']),
};

describe('CreateDeliveryScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the section headings and the main action', async () => {
    await render(<CreateDeliveryScreen />);
    expect(screen.getByRole('header', { name: 'New delivery' })).toBeOnTheScreen();
    for (const name of ['Route', 'Receiver', 'Package', 'Pickup time']) {
      expect(screen.getByRole('header', { name: name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Continue' })).toBeOnTheScreen();
  });

  it('takes the phone number of the receiver, and does not insist on it', async () => {
    await render(<CreateDeliveryScreen />);
    await fillTheForm();
    const phone = screen.getByLabelText('Phone number (optional)');
    await fireEvent.changeText(phone, 'call me');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Check this phone number')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();

    await fireEvent.changeText(phone, '+62 812-3456-7890');
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/delivery-confirmation',
      params: expect.objectContaining({ receiver: 'Rina Tester', receiverPhone: '+62 812-3456-7890' }),
    });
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
    await later();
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
    await later();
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
  it('swaps the two places', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(await shortcut('Pickup: Home'));
    await press('button', 'Swap');
    expect(screen.getByRole('button', { name: `Drop-off, ${HOME}` })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Pickup, Select/ })).toBeOnTheScreen();
    // An empty field is not a mistake yet.
    expect(screen.queryByText('Pickup location is required')).not.toBeOnTheScreen();
  });

  it('shows what is missing when the form is sent empty, and sends nothing', async () => {
    await render(<CreateDeliveryScreen />);
    await press('button', 'Continue');
    for (const message of [
      'Pickup location is required',
      'Destination is required',
      'Receiver name is required',
      'Package description is required',
      'Package size is required',
      'Package weight is required',
      'Select at least one package type',
    ]) {
      expect(await screen.findByText(message)).toBeOnTheScreen();
    }
    expect(router.push).not.toHaveBeenCalled();
  });

  describe('the addresses it offers', () => {
    it('are the ones of this customer: saved, from the profile, and used lately, each once', async () => {
      // It used to offer everybody the same address, which belonged to nobody here.
      (useAuth as jest.Mock).mockReturnValue({ user: { address: 'Jl. Profil No. 1' } });
      (addressApi.getRecent as jest.Mock).mockResolvedValue([
        { address: HOME },
        { address: 'Jl. Kemarin No. 2' },
      ]);
      await render(<CreateDeliveryScreen />);
      await shortcut('Pickup: Home');
      const offered = screen
        .getAllByRole('button', { name: /^Pickup: / })
        .map((button) => button.props.accessibilityLabel);
      expect(offered).toEqual([
        'Pickup: Home',
        'Pickup: Office',
        'Pickup: My address',
        'Pickup: Jl. Kemarin No. 2',
      ]);
      await press('button', 'Pickup: My address');
      expect(screen.getByRole('button', { name: 'Pickup, Jl. Profil No. 1' })).toBeOnTheScreen();
    });

    it('disappear once the field is filled, and the other field does not offer that one', async () => {
      await render(<CreateDeliveryScreen />);
      await fireEvent.press(await shortcut('Pickup: Home'));
      expect(screen.queryByRole('button', { name: /^Pickup: / })).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Drop-off: Home' })).not.toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Drop-off: Office' })).toBeOnTheScreen();
    });

    it('are left out when they cannot be loaded', async () => {
      (addressApi.list as jest.Mock).mockRejectedValue(new Error('offline'));
      (addressApi.getRecent as jest.Mock).mockResolvedValue([{ address: OFFICE }]);
      await render(<CreateDeliveryScreen />);
      expect(await shortcut(`Pickup: ${OFFICE}`)).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Pickup: Home' })).not.toBeOnTheScreen();
    });
  });

  it('does not take the same address twice', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ ...FILLED, to: HOME });
    await render(<CreateDeliveryScreen />);
    await press('button', 'Continue');
    expect(await screen.findByText('Pickup and drop-off are the same address')).toBeOnTheScreen();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('goes to the first field that is wrong, or the button seems dead', async () => {
    const spy = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
    // Complete when it opens, or it would scroll there by itself.
    (useLocalSearchParams as jest.Mock).mockReturnValue(FILLED);
    await render(<CreateDeliveryScreen />);
    await fireEvent.changeText(screen.getByLabelText('Package description'), '');
    const at = { Receiver: 300, Package: 520 };
    for (const [name, y] of Object.entries(at)) {
      // Each section tells the screen where it is.
      let node = screen.getByRole('header', { name }).parent;
      while (node && !node.props.onLayout) node = node.parent;
      await fireEvent(node!, 'layout', { nativeEvent: { layout: { y } } });
    }
    scrollTo.mockClear();
    await press('button', 'Continue');
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 520, animated: true }));
    spy.mockRestore();
  });

  it('rejects a weight over the limit of the chosen size', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Small' }));
    await fireEvent.changeText(screen.getByLabelText('Package weight'), '2');
    await fireEvent(screen.getByLabelText('Package weight'), 'blur');
    expect(await screen.findByText('2 kg exceeds the 0.5 kg limit for Small packages')).toBeOnTheScreen();
  });

  describe('when the drone comes', () => {
    it('is as soon as possible, unless the customer wants another time', async () => {
      await render(<CreateDeliveryScreen />);
      await fillTheForm();
      expect(screen.getByRole('radio', { name: /^Now/ })).toBeChecked();
      await press('button', 'Continue');
      await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/delivery-confirmation',
        params: { ...FILLED, pickupDate: '', pickupTime: '' },
      });
    });

    describe('at another time', () => {
      // 15:02 in Jakarta, and 23:02 the day before in Los Angeles.
      beforeEach(() => jest.useFakeTimers({ now: new Date('2026-03-16T08:02:00Z'), advanceTimers: true }));
      afterEach(() => jest.useRealTimers());

      it('starts in about half an hour, in Jakarta', async () => {
        await render(<CreateDeliveryScreen />);
        await fillTheForm();
        await later();
        await press('button', 'Continue');
        await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
        expect(router.push).toHaveBeenCalledWith({
          pathname: '/delivery-confirmation',
          params: { ...FILLED, pickupDate: '2026-03-16', pickupTime: '15:35' },
        });
      });

      it('keeps the time that was chosen, also after a look at "Now"', async () => {
        (useLocalSearchParams as jest.Mock).mockReturnValue({
          ...FILLED,
          pickupDate: '2026-03-20',
          pickupTime: '09:30',
        });
        await render(<CreateDeliveryScreen />);
        expect(screen.getByRole('radio', { name: /^Later/ })).toBeChecked();
        await press('radio', /^Now/);
        await later();
        await press('button', 'Continue');
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith(
            expect.objectContaining({
              params: { ...FILLED, pickupDate: '2026-03-20', pickupTime: '09:30' },
            }),
          ),
        );
      });

      it('says whose time it is to a phone with another clock', async () => {
        const offset = jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-8 * 60);
        await render(<CreateDeliveryScreen />);
        await later();
        expect(screen.getByText('In Jakarta time (WIB), where the drones fly.')).toBeOnTheScreen();
        offset.mockReturnValue(-7 * 60);
        await press('radio', /^Now/);
        await later();
        expect(screen.queryByText(/In Jakarta time/)).not.toBeOnTheScreen();
        offset.mockRestore();
      });

      it('has to be in the future, and only matters when it is used', async () => {
        (useLocalSearchParams as jest.Mock).mockReturnValue({
          ...FILLED,
          pickupDate: '2026-03-16',
          pickupTime: '14:00',
        });
        await render(<CreateDeliveryScreen />);
        await press('button', 'Continue');
        expect(await screen.findByText('Pickup time must be later than the current time')).toBeOnTheScreen();
        expect(router.push).not.toHaveBeenCalled();
        await press('radio', /^Now/);
        await press('button', 'Continue');
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith(
            expect.objectContaining({ params: { ...FILLED, pickupDate: '', pickupTime: '' } }),
          ),
        );
      });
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

  it('starts from a link with anything in it, without falling over', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      from: ['a', 'b'],
      packageTypes: '{"not":"a list"',
    });
    await render(<CreateDeliveryScreen />);
    expect(screen.getByRole('button', { name: /^Pickup, Select/ })).toBeOnTheScreen();
  });

  it('opens the location picker from a route row', async () => {
    await render(<CreateDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Pickup, / }));
    expect(screen.getByRole('header', { name: 'Pickup location' })).toBeOnTheScreen();
  });
});
