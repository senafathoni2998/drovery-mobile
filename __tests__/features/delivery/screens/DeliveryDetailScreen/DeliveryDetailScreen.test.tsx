import React from 'react';
import { Alert, Share, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DeliveryDetailScreen } from '@/features/delivery/screens/DeliveryDetailScreen/DeliveryDetailScreen';
import { useDeliveryTracking } from '@/features/delivery/hooks/useDeliveryTracking';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { clearHandoffCode, getHandoffCode } from '@/features/delivery/services/handoffCodeStore';
import { useRating } from '@/features/delivery/hooks/useRating';
import { favoriteApi } from '@/features/favorites/services/favoriteApi';
import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { formatWireDate, toWireDate } from '@/features/delivery/utils/pickupDateTime';
import { ApiError } from '@/services/api/apiClient';
import { palette } from '@/styles/common';

jest.mock('@/features/delivery/hooks/useDeliveryTracking', () => ({ useDeliveryTracking: jest.fn() }));
jest.mock('@/features/delivery/hooks/useRating', () => ({ useRating: jest.fn() }));
jest.mock('@/features/delivery/services/deliveryApi', () => ({
  deliveryApi: { cancel: jest.fn(), reorder: jest.fn(), confirmHandoff: jest.fn(), newHandoffCode: jest.fn() },
}));
jest.mock('@/features/delivery/services/handoffCodeStore', () => ({
  getHandoffCode: jest.fn(),
  clearHandoffCode: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/features/favorites/services/favoriteApi', () => ({ favoriteApi: { create: jest.fn() } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refetch = jest.fn();

const TODAY = jakartaTime().date;
const eta = new Date();
eta.setHours(11, 0, 0, 0);

const delivery = {
  id: 'd-1',
  trackingId: 'A3F9C1B2',
  userId: 'u-1',
  status: 'IN_TRANSIT',
  failureReason: null,
  fromAddress: 'Jl. Contoh Asal No. 21',
  toAddress: 'Jl. Contoh Tujuan No. 7',
  receiver: 'Raka Contoh',
  packages: 'Aspirin (Healthcare)',
  packageSize: 'Medium',
  packageWeight: 0.7,
  packageTypes: ['Healthcare'],
  pickupDate: `${TODAY}T00:00:00.000Z`,
  pickupTime: '09:00',
  estimatedDelivery: null,
  tracking: { eta: eta.toISOString() },
  estimatedPrice: 14.53,
  payment: { status: 'COMPLETED', amount: 14.53 },
  proofOfDelivery: null,
};

function mockDelivery(overrides: Record<string, unknown> = {}, state: Record<string, unknown> = {}) {
  (useDeliveryTracking as jest.Mock).mockReturnValue({
    data: { ...delivery, ...overrides },
    loading: false,
    error: null,
    refetch,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'd-1' });
  (useRating as jest.Mock).mockReturnValue({
    rating: null,
    loading: false,
    submitting: false,
    error: null,
    submit: jest.fn(),
  });
  (getHandoffCode as jest.Mock).mockResolvedValue(null);
  refetch.mockResolvedValue(undefined);
  mockDelivery();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('DeliveryDetailScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and the back button goes back', async () => {
    await render(<DeliveryDetailScreen />);
    expect(screen.getByRole('header', { name: 'Delivery detail' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('shows the delivery summary card with status, id, package and arrival time', async () => {
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText('In Transit')).toBeOnTheScreen();
    expect(screen.getByText('ID A3F9C1B2')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Aspirin (Healthcare)' })).toBeOnTheScreen();
    expect(screen.getByText('Arrives by')).toBeOnTheScreen();
    expect(screen.getByText('11:00 AM')).toBeOnTheScreen();
  });

  it('says Pickup, not Arrives by, while the arrival is not known', async () => {
    mockDelivery({ status: 'PENDING', tracking: null });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText('Pickup')).toBeOnTheScreen();
    expect(screen.getByText('09:00 AM')).toBeOnTheScreen();
    expect(screen.queryByText('Arrives by')).toBeNull();
    // The row that used to repeat the pickup time as an estimate.
    expect(screen.queryByText('Estimated date')).toBeNull();
  });

  it('opens the map from the summary card', async () => {
    await render(<DeliveryDetailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Track on map' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/track-on-map', params: { id: 'd-1' } });
  });

  it('lists the status steps and describes only the current one', async () => {
    await render(<DeliveryDetailScreen />);
    expect(screen.getByRole('header', { name: 'Status' })).toBeOnTheScreen();
    expect(screen.getByText('Pickup Scheduled')).toBeOnTheScreen();
    expect(screen.getByText('Drone in Delivery')).toBeOnTheScreen();
    expect(screen.getByText('Drone Delivered')).toBeOnTheScreen();
    expect(screen.getByText('The drone is delivering the package to the drop-off point.')).toBeOnTheScreen();
    expect(screen.queryByText('A drone has been dispatched and is heading to the pickup location.')).toBeNull();
  });

  it('shows the route and the detail rows', async () => {
    await render(<DeliveryDetailScreen />);
    expect(screen.getByRole('header', { name: 'Details' })).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Asal No. 21')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Tujuan No. 7')).toBeOnTheScreen();
    expect(screen.getByText('Sender')).toBeOnTheScreen();
    expect(screen.getByText('You')).toBeOnTheScreen();
    expect(screen.getByText('Receiver')).toBeOnTheScreen();
    expect(screen.getByText('Raka Contoh')).toBeOnTheScreen();
    expect(screen.getByText('Pickup date')).toBeOnTheScreen();
    expect(screen.getByText(`${formatWireDate(TODAY)}, 09:00 AM`)).toBeOnTheScreen();
    expect(screen.getByText('Estimated date')).toBeOnTheScreen();
    // On the clock of this phone. Between midnight and seven in Jakarta that is another day in UTC.
    expect(screen.getByText(`${formatWireDate(toWireDate(eta))}, 11:00 AM`)).toBeOnTheScreen();
    expect(screen.getByText('Package')).toBeOnTheScreen();
    expect(screen.getByText('Medium, 0.7 kg')).toBeOnTheScreen();
    expect(screen.getByText('Payment')).toBeOnTheScreen();
    expect(screen.getByText('Paid')).toBeOnTheScreen();
    expect(screen.getByText('$14.53')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  describe('what the receiver should know', () => {
    const shareUrl = 'https://drovery.example.com/api/v1/t/abc';
    const share = jest.spyOn(Share, 'share');
    beforeEach(() => share.mockReset().mockResolvedValue({ action: 'sharedAction' }));
    const shared = async () => {
      await fireEvent.press(await screen.findByRole('button', { name: 'Share with Raka Contoh' }));
      return (share.mock.calls[0][0] as { message: string }).message;
    };

    it('can be shared while it is under way, with the code that is kept on this phone', async () => {
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      mockDelivery({ shareUrl });
      await render(<DeliveryDetailScreen />);
      const message = await shared();
      expect(getHandoffCode).toHaveBeenCalledWith('d-1');
      expect(message).toContain(shareUrl);
      expect(message).toContain('482913');
    });

    it('is the link alone on a phone without the code', async () => {
      (getHandoffCode as jest.Mock).mockResolvedValue(null);
      mockDelivery({ shareUrl });
      await render(<DeliveryDetailScreen />);
      expect(await shared()).not.toMatch(/code/i);
    });

    it.each(['DELIVERED', 'CANCELED', 'DELIVERY_FAILED', 'RETURNING'])('is not offered any more when it is %s', async (status) => {
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      mockDelivery({ shareUrl, status });
      await render(<DeliveryDetailScreen />);
      expect(screen.queryByText('For Raka Contoh')).toBeNull();
    });

    it('has the phone number with the other details', async () => {
      mockDelivery({ receiverPhone: '081234567890' });
      await render(<DeliveryDetailScreen />);
      expect(screen.getByText('081234567890')).toBeOnTheScreen();
    });
  });

  it('starts a conversation about this delivery', async () => {
    await render(<DeliveryDetailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Contact support/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/support-ticket', params: { about: 'A3F9C1B2' } });
  });

  describe('keeping it for later', () => {
    const open = () => fireEvent.press(screen.getByRole('button', { name: /Save to favorites/ }));
    const create = favoriteApi.create as jest.Mock;

    it('is saved under a name, and then leads to the favorites', async () => {
      create.mockResolvedValue({});
      await render(<DeliveryDetailScreen />);
      await open();
      expect(screen.getByLabelText('Name')).toHaveProp('value', 'Aspirin (Healthcare) to Raka Contoh');
      await fireEvent.changeText(screen.getByLabelText('Name'), ' Medicine for Raka ');
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      expect(create).toHaveBeenCalledWith({ label: 'Medicine for Raka', deliveryId: 'd-1' });
      await fireEvent.press(screen.getByRole('button', { name: /Saved to favorites/ }));
      expect(router.push).toHaveBeenCalledWith('/favorites');
    });

    it('needs a name, and says why it was not saved', async () => {
      await render(<DeliveryDetailScreen />);
      await open();
      await fireEvent.changeText(screen.getByLabelText('Name'), '  ');
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      expect(screen.getByText('Give it a name')).toBeOnTheScreen();
      expect(create).not.toHaveBeenCalled();
      create.mockRejectedValueOnce(new Error('No connection'));
      await fireEvent.changeText(screen.getByLabelText('Name'), 'Medicine');
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      expect(screen.getByText('No connection')).toBeOnTheScreen();
      expect(screen.queryByText('Saved to favorites')).toBeNull();
    });
  });

  it('can be repeated, at the time that it was picked up', async () => {
    await render(<DeliveryDetailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Repeat this delivery/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/repeat-delivery',
      params: expect.objectContaining({
        from: 'Jl. Contoh Asal No. 21',
        receiver: 'Raka Contoh',
        pickupTime: '09:00',
      }),
    });
  });

  it('starts the workflow of the current step with the delivery id, not the tracking id', async () => {
    mockDelivery({ status: 'PICKUP_IN_PROGRESS' });
    await render(<DeliveryDetailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Load package' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/workflow',
      params: { workflowId: 'load_package', deliveryId: 'd-1' },
    });
  });

  it('asks before canceling and cancels only after the owner confirms', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    (deliveryApi.cancel as jest.Mock).mockResolvedValue(undefined);
    mockDelivery({ status: 'PENDING' });
    await render(<DeliveryDetailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel delivery' }));
    expect(alert).toHaveBeenCalledWith(
      'Cancel delivery?',
      'This will cancel the delivery and recall the drone. This cannot be undone.',
      expect.any(Array),
    );
    expect(deliveryApi.cancel).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => Promise<void> }[];
    await act(async () => {
      await buttons.find((b) => b.text === 'Cancel delivery')!.onPress!();
    });
    expect(deliveryApi.cancel).toHaveBeenCalledWith('d-1');
    expect(refetch).toHaveBeenCalled();
    alert.mockRestore();
  });

  it('offers to order again once the delivery is settled, with a look at the price first', async () => {
    mockDelivery({ status: 'DELIVERED' });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByRole('button', { name: 'Cancel delivery' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /Order again/ }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/delivery-confirmation',
      params: expect.objectContaining({
        from: 'Jl. Contoh Asal No. 21',
        to: 'Jl. Contoh Tujuan No. 7',
        receiver: 'Raka Contoh',
        pickupDate: '', // not its own time, which is over
        pickupTime: '',
      }),
    });
  });

  it('confirms the handoff with the typed code while the drone waits for the recipient', async () => {
    (deliveryApi.confirmHandoff as jest.Mock).mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockDelivery({ status: 'AWAITING_HANDOFF' });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByRole('button', { name: 'Unload package' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '482913');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm handoff' }));
    await waitFor(() => expect(deliveryApi.confirmHandoff).toHaveBeenCalledWith('d-1', '482913'));
    await waitFor(() => expect(refetch).toHaveBeenCalled());
    alert.mockRestore();
  });

  it('asks for the code before anything else when the drone waits for it', async () => {
    mockDelivery({ status: 'AWAITING_HANDOFF' });
    await render(<DeliveryDetailScreen />);
    const page = JSON.stringify(screen.toJSON());
    expect(page).toContain('Confirm handoff');
    expect(page.indexOf('Confirm handoff')).toBeLessThan(page.indexOf('"Status"'));
  });

  it('says that the receiver can type it too, when they have a page for it', async () => {
    mockDelivery({ status: 'AWAITING_HANDOFF', shareUrl: 'https://drovery.example.com/api/v1/t/abc' });
    await render(<DeliveryDetailScreen />);
    const theyCan = 'Raka Contoh can also type it on the page of the link that you sent.';
    expect(screen.getByText(theyCan)).toBeOnTheScreen();

    mockDelivery({ status: 'AWAITING_HANDOFF', shareUrl: null });
    await screen.rerender(<DeliveryDetailScreen />);
    expect(screen.queryByText(theyCan)).toBeNull();
  });

  it('says what too many wrong codes lead to, before and after', async () => {
    (deliveryApi.confirmHandoff as jest.Mock).mockRejectedValue(new ApiError(423, { message: 'Locked' }));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    mockDelivery({ status: 'AWAITING_HANDOFF' });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText('After 5 wrong codes the drone takes the package back.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm handoff' }));
    await waitFor(() => expect(refetch).toHaveBeenCalled());
    expect(alert).toHaveBeenCalledWith(
      'Too many wrong codes',
      'The drone takes the package back to its base. Write to support about what happens next.',
    );
    alert.mockRestore();
  });

  it('cannot confirm the handoff again while the delivery is loaded again', async () => {
    (deliveryApi.confirmHandoff as jest.Mock).mockResolvedValue(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    let loaded = () => {};
    refetch.mockReturnValue(new Promise<void>((resolve) => { loaded = resolve; }));
    mockDelivery({ status: 'AWAITING_HANDOFF' });
    await render(<DeliveryDetailScreen />);
    const confirm = () => screen.getByRole('button', { name: 'Confirm handoff' });
    await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '482913');
    await fireEvent.press(confirm());
    await waitFor(() => expect(refetch).toHaveBeenCalled());

    expect(confirm()).toBeBusy();

    await act(async () => loaded());
    expect(confirm()).not.toBeBusy();
    alert.mockRestore();
  });

  describe('when the customer does not know the handoff code', () => {
    const arrive = async () => {
      mockDelivery({ status: 'AWAITING_HANDOFF' });
      await render(<DeliveryDetailScreen />);
    };
    const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
    const SHOW = 'Forgot the code? Show mine';

    it('shows the one that is kept on this phone', async () => {
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      await arrive();
      await press(SHOW);
      expect(await screen.findByText('482913')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Get a new code' })).toBeNull();
    });

    it('offers a new one when this phone has none, and warns that it replaces the old one', async () => {
      (deliveryApi.newHandoffCode as jest.Mock).mockResolvedValue('730164');
      await arrive();
      expect(screen.queryByRole('button', { name: 'Get a new code' })).toBeNull();
      await press(SHOW);
      expect(await screen.findByText(/The code from before will stop working/)).toBeOnTheScreen();
      expect(deliveryApi.newHandoffCode).not.toHaveBeenCalled();

      await press('Get a new code');

      expect(deliveryApi.newHandoffCode).toHaveBeenCalledWith('d-1');
      expect(await screen.findByText('730164')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Get a new code' })).toBeNull();
    });

    it('says why there is no new one, and lets the customer try again', async () => {
      (deliveryApi.newHandoffCode as jest.Mock).mockRejectedValue(new ApiError(0, { message: 'Request timed out' }));
      await arrive();
      await press(SHOW);
      await press('Get a new code');
      expect(await screen.findByText(/Request timed out/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Get a new code' })).toBeEnabled();
    });

    it('loads the delivery again when there is nothing left to hand over', async () => {
      (deliveryApi.newHandoffCode as jest.Mock).mockRejectedValue(
        new ApiError(409, { message: 'This delivery no longer needs a handoff code.' }),
      );
      await arrive();
      await press(SHOW);
      expect(refetch).not.toHaveBeenCalled();
      await press('Get a new code');
      await waitFor(() => expect(refetch).toHaveBeenCalledTimes(1));
    });

    it('offers a new one when the one on this phone was replaced elsewhere', async () => {
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      (deliveryApi.confirmHandoff as jest.Mock).mockRejectedValue(
        new ApiError(401, { message: 'Invalid handoff code.', code: 'HANDOFF_INVALID_CODE' }),
      );
      await arrive();
      await press(SHOW);
      await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '482913');
      await press('Confirm handoff');
      expect(await screen.findByText(/That code isn't right/)).toBeOnTheScreen();
      expect(clearHandoffCode).toHaveBeenCalledWith('d-1');
      expect(screen.queryByText('482913')).toBeNull();
      expect(screen.getByRole('button', { name: 'Get a new code' })).toBeOnTheScreen();
    });

    it('keeps the one on this phone when something else was typed', async () => {
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      (deliveryApi.confirmHandoff as jest.Mock).mockRejectedValue(
        new ApiError(401, { message: 'Invalid handoff code.', code: 'HANDOFF_INVALID_CODE' }),
      );
      await arrive();
      await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '482931');
      await press('Confirm handoff');
      expect(await screen.findByText(/That code isn't right/)).toBeOnTheScreen();
      expect(clearHandoffCode).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Get a new code' })).toBeNull();
    });

    it('keeps the one on this phone when the session ended', async () => {
      // A 401 as well, but it says nothing about the code.
      (getHandoffCode as jest.Mock).mockResolvedValue('482913');
      (deliveryApi.confirmHandoff as jest.Mock).mockRejectedValue(
        new ApiError(401, { message: 'Session expired. Please login again.' }),
      );
      await arrive();
      await fireEvent.changeText(screen.getByLabelText('6-digit handoff code'), '482913');
      await press('Confirm handoff');
      expect(clearHandoffCode).not.toHaveBeenCalled();
    });
  });

  // States the artboard omits
  it('shows a spinner and no content while loading', async () => {
    mockDelivery({}, { data: null, loading: true });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByText('Status')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Contact support' })).toBeNull();
  });

  it('keeps the delivery in view while it is loaded again', async () => {
    mockDelivery({}, { loading: true });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByRole('button', { name: /Contact support/ })).toBeOnTheScreen();
  });

  it('does not show one delivery while it loads another', async () => {
    mockDelivery({ id: 'd-0' }, { loading: true });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByRole('button', { name: 'Contact support' })).toBeNull();
  });

  it('offers to try again when the delivery cannot be loaded', async () => {
    (useDeliveryTracking as jest.Mock).mockReturnValue({ data: null, loading: false, error: 'Network error', refetch });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText("Couldn't load this delivery")).toBeOnTheScreen();
    expect(screen.getByText('Network error')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the page when it cannot be loaded again, and says that it may be out of date', async () => {
    mockDelivery({}, { error: 'Network error' });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText("Couldn't refresh this delivery. This may be out of date.")).toBeOnTheScreen();
    expect(screen.getByText('Raka Contoh')).toBeOnTheScreen();
  });

  it('names the day and time the customer booked in the first step', async () => {
    mockDelivery({ status: 'SCHEDULED', pickupDate: '2027-01-02T00:00:00.000Z', pickupTime: '10:30', tracking: null });
    await render(<DeliveryDetailScreen />);
    expect(
      screen.getByText('The pickup starts on Jan 2, 2027, 10:30 AM. A drone will come to the pickup location.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/2025/)).toBeNull();
  });

  describe('a canceled delivery', () => {
    const canceled = { status: 'CANCELED', tracking: null, payment: { status: 'REFUNDED', amount: 14.53 } };

    it('does not look like one that is still going to happen', async () => {
      mockDelivery(canceled);
      await render(<DeliveryDetailScreen />);
      // Neither the timeline with its "A drone will come", nor a map to follow, nor a time.
      expect(screen.queryByRole('header', { name: 'Status' })).toBeNull();
      expect(screen.queryByText(/drone will come to/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Track on map' })).toBeNull();
      expect(screen.queryByText('Pickup')).toBeNull();
      expect(screen.getByText(/This delivery is not going ahead\./)).toBeOnTheScreen();
    });

    it('is not drawn in the green of a delivery that is on its way', async () => {
      mockDelivery(canceled);
      await render(<DeliveryDetailScreen />);
      const card = StyleSheet.flatten(screen.getByTestId('delivery-hero').props.style);
      expect(card.backgroundColor).not.toBe(palette.green);
      const [pill] = screen.getAllByText('Canceled');
      expect(StyleSheet.flatten(pill.props.style).color).toBe(palette.red);
    });

    it('says how much is back, and where', async () => {
      mockDelivery({ ...canceled, money: { creditsUsed: 2, returned: 16.53 } });
      await render(<DeliveryDetailScreen />);
      expect(
        screen.getByText('This delivery is not going ahead. $16.53 is back in your Drovery wallet.'),
      ).toBeOnTheScreen();
      expect(screen.getByText('Paid with credits')).toBeOnTheScreen();
      expect(screen.getByText('$2.00')).toBeOnTheScreen();
      expect(screen.getByText('Back in your wallet')).toBeOnTheScreen();
      expect(screen.getByText('$16.53')).toBeOnTheScreen();
    });

    it.each([
      ['the payment was never made', { status: 'PENDING', amount: 14.53 }],
      ['the payment failed', { status: 'FAILED', amount: 14.53 }],
      ['there is no payment on record', null],
    ])('says nothing was charged when %s', async (_why, payment) => {
      mockDelivery({ ...canceled, payment });
      await render(<DeliveryDetailScreen />);
      expect(screen.getByText(/You were not charged\./)).toBeOnTheScreen();
      expect(screen.getByText('Not charged')).toBeOnTheScreen();
      expect(screen.queryByText('Pending')).toBeNull();
    });

    it('sends the customer to support when the money has not come back', async () => {
      mockDelivery({ ...canceled, payment: { status: 'COMPLETED', amount: 14.53 } });
      await render(<DeliveryDetailScreen />);
      expect(screen.getByText(/has not been returned yet\. Please contact support\./)).toBeOnTheScreen();
    });

    it('can be ordered again', async () => {
      mockDelivery(canceled);
      await render(<DeliveryDetailScreen />);
      expect(screen.getByRole('button', { name: /Order again/ })).toBeOnTheScreen();
    });
  });

  it('keeps the green card and the map for a delivery that is on its way', async () => {
    await render(<DeliveryDetailScreen />);
    expect(screen.getByTestId('delivery-hero')).toHaveStyle({ backgroundColor: palette.green });
    expect(screen.getByRole('button', { name: 'Track on map' })).toBeOnTheScreen();
  });

  it('explains why a delivery failed', async () => {
    mockDelivery({ status: 'DELIVERY_FAILED', failureReason: 'WEATHER_ABORT' });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText(/The flight was aborted due to unsafe weather\./)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Unload package' })).toBeNull();
  });

  it('does not tick any step of a delivery that failed: the drone may never have left', async () => {
    mockDelivery({ status: 'DELIVERY_FAILED', failureReason: 'WEATHER_ABORT' });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByRole('header', { name: 'Status' })).toBeNull();
    expect(screen.queryByText('Drone Arrived at Pickup Location')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Track on map' })).toBeNull();
  });

  it('keeps the steps of one that is flown back: it was picked up', async () => {
    mockDelivery({ status: 'RETURNING', failureReason: 'WEATHER_ABORT' });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByLabelText('Drone Arrived at Pickup Location, done')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Track on map' })).toBeOnTheScreen();
  });

  it('leaves out credits and money back when there are none', async () => {
    mockDelivery({ money: { creditsUsed: 0, returned: 0 } });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryByText('Paid with credits')).toBeNull();
    expect(screen.queryByText('Back in your wallet')).toBeNull();
  });

  it('says where the refund of a failed delivery went', async () => {
    mockDelivery({
      status: 'DELIVERY_FAILED',
      failureReason: 'WEATHER_ABORT',
      payment: { status: 'REFUNDED', amount: 14.53 },
    });
    await render(<DeliveryDetailScreen />);
    expect(
      screen.getByText('The flight was aborted due to unsafe weather. Your refund is in your Drovery wallet.'),
    ).toBeOnTheScreen();
  });

  const proof = {
    id: 'p-1',
    deliveryId: 'd-1',
    photoUrl: 'https://example.test/proof.jpg',
    recipientName: 'Raka Contoh',
    lat: null,
    lng: null,
    notes: 'Left at the door',
    capturedAt: new Date(2026, 11, 15, 11, 5).toISOString(),
  };

  it('shows the proof of delivery with its details and the photo button', async () => {
    mockDelivery({ status: 'DELIVERED', proofOfDelivery: proof });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText('Proof of Delivery')).toBeOnTheScreen();
    expect(screen.getByLabelText('Delivery photo')).toBeOnTheScreen();
    expect(screen.queryByText('No photo yet')).toBeNull();
    expect(screen.getByText('Received by Raka Contoh')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Take delivery photo' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/capture-proof', params: { id: 'd-1' } });
  });

  it.each([
    ['RECEIVER', 'Raka Contoh entered the code'],
    ['SENDER', 'You entered the code'],
    [null, null], // handed over before the receiver could
  ])('says who entered the code: %s', async (confirmedBy, says) => {
    mockDelivery({ status: 'DELIVERED', proofOfDelivery: { ...proof, confirmedBy } });
    await render(<DeliveryDetailScreen />);
    expect(screen.queryAllByText(/entered the code/)).toHaveLength(says ? 1 : 0);
    if (says) expect(screen.getByText(says)).toBeOnTheScreen();
  });

  it('says so when there is no photo of the delivery', async () => {
    mockDelivery({ status: 'DELIVERED', proofOfDelivery: { ...proof, photoUrl: null } });
    await render(<DeliveryDetailScreen />);
    expect(screen.getByText('No photo yet')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Delivery photo')).toBeNull();
    expect(screen.getByText('Received by Raka Contoh')).toBeOnTheScreen();
  });

  it('keeps the last button clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<DeliveryDetailScreen />);
    const scroll = screen.getByTestId('delivery-detail-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBe(48);
  });
});
