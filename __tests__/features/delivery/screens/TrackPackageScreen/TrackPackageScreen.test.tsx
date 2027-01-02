import React from 'react';
import { AccessibilityInfo, Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TrackPackageScreen } from '@/features/delivery/screens/TrackPackageScreen/TrackPackageScreen';
import { useActiveDeliveries } from '@/features/home/hooks/useActiveDeliveries';
import { deliveryApi } from '@/features/delivery/services/deliveryApi';
import { ApiError } from '@/services/api/apiClient';

jest.mock('@/features/home/hooks/useActiveDeliveries', () => ({ useActiveDeliveries: jest.fn() }));
jest.mock('@/features/delivery/services/deliveryApi', () => ({ deliveryApi: { track: jest.fn() } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const track = deliveryApi.track as jest.Mock;

const aspirin = {
  id: 'd-1',
  trackingId: 'A3F9C1B2',
  status: 'IN_TRANSIT',
  packages: 'Aspirin (Healthcare)',
  fromAddress: 'Jl. Contoh Asal No. 21',
  toAddress: 'Jl. Contoh Tujuan No. 7',
};
const bento = {
  id: 'd-2',
  trackingId: '7D20E4A9',
  status: 'DRONE_ASSIGNED',
  packages: 'Bento lunch (Food)',
  fromAddress: 'Jl. Contoh Satu No. 10',
  toAddress: 'Jl. Contoh Dua No. 88',
};

function mockActive(data: unknown[] = [aspirin, bento]) {
  (useActiveDeliveries as jest.Mock).mockReturnValue({ data, loading: false, error: null, refetch: jest.fn() });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  track.mockRejectedValue(new ApiError(404, { message: 'Delivery not found' }));
  mockActive();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('TrackPackageScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and the back button goes back', async () => {
    await render(<TrackPackageScreen />);
    expect(screen.getByRole('header', { name: 'Track package' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('asks for the tracking id in a labelled field and explains where to find it', async () => {
    await render(<TrackPackageScreen />);
    expect(
      screen.getByText('Enter your tracking ID to get real-time updates on your delivery.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Tracking ID')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('For example A3F9C1B2')).toBeOnTheScreen();
    expect(
      screen.getByText('You see the tracking ID when you place an order, and on the page of the delivery.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Track package' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Scan QR' })).toBeOnTheScreen();
  });

  it('types the id in capitals and clears it from the field', async () => {
    await render(<TrackPackageScreen />);
    expect(screen.queryByRole('button', { name: 'Clear tracking ID' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), 'a3f9c1b2');
    expect(screen.getByLabelText('Tracking ID').props.value).toBe('A3F9C1B2');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear tracking ID' }));
    expect(screen.getByLabelText('Tracking ID').props.value).toBe('');
  });

  it('lists what is on the way as one card with route, status and id', async () => {
    await render(<TrackPackageScreen />);
    expect(screen.getByRole('header', { name: 'On the way' })).toBeOnTheScreen();
    expect(screen.getByText('Aspirin (Healthcare)')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Asal No. 21')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Tujuan No. 7')).toBeOnTheScreen();
    expect(screen.getByText('In Transit')).toBeOnTheScreen();
    expect(screen.getByText('#A3F9C1B2')).toBeOnTheScreen();
    expect(screen.getByText('Drone Assigned')).toBeOnTheScreen();
    expect(screen.getByText('#7D20E4A9')).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('looks the id up and opens the delivery that was found', async () => {
    track.mockResolvedValue({ id: 'd-9' });
    await render(<TrackPackageScreen />);
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), ' a3f9c1b2 ');
    await fireEvent.press(screen.getByRole('button', { name: 'Track package' }));
    await waitFor(() => expect(track).toHaveBeenCalledWith('A3F9C1B2'));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-9' } }),
    );
  });

  it('looks the id up when the keyboard submits it', async () => {
    track.mockResolvedValue({ id: 'd-9' });
    await render(<TrackPackageScreen />);
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), 'A3F9C1B2');
    await fireEvent(screen.getByLabelText('Tracking ID'), 'submitEditing');
    await waitFor(() => expect(track).toHaveBeenCalledWith('A3F9C1B2'));
  });

  it('does nothing while the field is empty', async () => {
    await render(<TrackPackageScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Track package' }));
    expect(track).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('opens the scanner', async () => {
    await render(<TrackPackageScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Scan QR' }));
    expect(router.push).toHaveBeenCalledWith('/qr-scanner');
  });

  it('opens a recent delivery by its database id', async () => {
    await render(<TrackPackageScreen />);
    await fireEvent.press(screen.getByText('Bento lunch (Food)'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-2' } });
  });

  it('opens the list of everything that is on the way', async () => {
    await render(<TrackPackageScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'View all' }));
    expect(router.push).toHaveBeenCalledWith('/orders?tab=current');
  });

  // States the artboard omits
  it('does not say that there is none when nobody answered', async () => {
    track.mockRejectedValue(new ApiError(0, { message: 'No internet connection' }));
    await render(<TrackPackageScreen />);
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), 'A3F9C1B2');
    await fireEvent.press(screen.getByRole('button', { name: 'Track package' }));
    expect(screen.getByRole('alert', { name: 'No internet connection' })).toBeOnTheScreen();
    expect(screen.queryByText(/No delivery found/)).toBeNull();
  });

  it('says so under the field when no delivery matches, announces it, and drops the message once the id changes', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => undefined);
    await render(<TrackPackageScreen />);
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), 'xyz123');
    await fireEvent.press(screen.getByRole('button', { name: 'Track package' }));
    const message = await screen.findByRole('alert');
    expect(within(message).getByText('No delivery found with that tracking ID.')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('No delivery found with that tracking ID.', { queue: true });
    expect(alert).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Tracking ID'), 'xyz124');
    expect(screen.queryByRole('alert')).toBeNull();
    alert.mockRestore();
    announce.mockRestore();
  });

  it('leaves out that card when nothing is active', async () => {
    mockActive([]);
    await render(<TrackPackageScreen />);
    expect(screen.queryByRole('header', { name: 'On the way' })).toBeNull();
    expect(screen.queryByText('View all')).toBeNull();
    expect(screen.queryByText('Aspirin (Healthcare)')).toBeNull();
  });

  it('keeps the last card clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<TrackPackageScreen />);
    const scroll = screen.getByTestId('track-package-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBe(48);
  });
});
