import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LocationPickerModal } from '@/features/delivery/screens/CreateDeliveryScreen/components/LocationPickerModal';
import { geoApi } from '@/features/delivery/services/geoApi';
import { getCurrentCoordsSafely } from '@/features/delivery/utils/currentLocation';

jest.mock('@/features/delivery/services/geoApi', () => ({
  geoApi: { reverse: jest.fn(), geocode: jest.fn() },
}));
jest.mock('@/features/delivery/utils/currentLocation', () => ({
  getCurrentCoordsSafely: jest.fn(),
}));

// The shared map mock is a plain view; the picker moves the map through a ref.
jest.mock('react-native-maps', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  const MockMapView = forwardRef(function MockMapView(props: any, ref: any) {
    useImperativeHandle(ref, () => ({ animateToRegion: jest.fn() }));
    return <View testID="mock-map-view" {...props} />;
  });
  return { __esModule: true, default: MockMapView, Marker: () => null };
});

const reverse = geoApi.reverse as jest.Mock;
const getCoords = getCurrentCoordsSafely as jest.Mock;

const onConfirm = jest.fn();
const onCancel = jest.fn();

async function open() {
  await render(
    <LocationPickerModal visible title="Pickup location" label="Pickup" onConfirm={onConfirm} onCancel={onCancel} />,
  );
}

const tapMap = (latitude: number, longitude: number) =>
  fireEvent(screen.getByTestId('mock-map-view'), 'press', { nativeEvent: { coordinate: { latitude, longitude } } });

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  getCoords.mockResolvedValue(null);
  reverse.mockResolvedValue('Jl. Contoh No. 5');
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReset();
});

describe('LocationPickerModal', () => {
  // What the restyle introduces
  it('leaves the map\'s own location button off, the sheet has its own', async () => {
    await open();
    expect(screen.getByTestId('mock-map-view')).toHaveProp('showsMyLocationButton', false);
  });

  it('opens with the title, the search field and the two actions', async () => {
    await open();
    expect(screen.getByRole('header', { name: 'Pickup location' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Search an address')).toHaveProp('placeholder', 'Search an address...');
    expect(screen.getByRole('button', { name: 'Use my current location' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pick location' })).toBeOnTheScreen();
    expect(screen.getByText('Pickup')).toBeOnTheScreen();
    expect(screen.getByText('Tap on the map to select a location')).toBeOnTheScreen();
  });

  it('has a named close button', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  // Behaviour that must survive
  it('cannot be confirmed before a place is chosen', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'Pick location' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Pick location' }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('reads the address of a tapped point and confirms it', async () => {
    await open();
    await tapMap(3.14, 101.69);
    expect(await screen.findByText('Jl. Contoh No. 5')).toBeOnTheScreen();
    expect(reverse).toHaveBeenCalledWith(3.14, 101.69);
    await fireEvent.press(screen.getByRole('button', { name: 'Pick location' }));
    expect(onConfirm).toHaveBeenCalledWith('Jl. Contoh No. 5');
  });

  it('uses the current location', async () => {
    getCoords.mockResolvedValue({ latitude: 3.2, longitude: 101.7 });
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Use my current location' }));
    await waitFor(() => expect(reverse).toHaveBeenCalledWith(3.2, 101.7));
    expect(await screen.findByText('Jl. Contoh No. 5')).toBeOnTheScreen();
  });

  it('searches and picks a result', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      json: async () => [{ place_id: '1', display_name: 'Jl. Hasil Cari 9', lat: '3.3', lon: '101.8' }],
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await open();
    const input = screen.getByLabelText('Search an address');
    await fireEvent.changeText(input, 'Hasil');
    await fireEvent(input, 'submitEditing');
    await fireEvent.press(await screen.findByRole('button', { name: 'Jl. Hasil Cari 9' }));
    expect(fetchMock.mock.calls[0][0]).toContain('q=Hasil');
    await fireEvent.press(screen.getByRole('button', { name: 'Pick location' }));
    expect(onConfirm).toHaveBeenCalledWith('Jl. Hasil Cari 9');
  });

  it('clears the search text', async () => {
    await open();
    await fireEvent.changeText(screen.getByLabelText('Search an address'), 'abc');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByLabelText('Search an address')).toHaveProp('value', '');
  });

  // States the artboard omits
  it('shows a busy state while the current location is being read', async () => {
    let resolve: (v: unknown) => void = () => {};
    getCoords.mockImplementation(() => new Promise((r) => { resolve = r; }));
    await open();
    await act(async () => {}); // the on-open lookup
    const press = fireEvent.press(screen.getByRole('button', { name: 'Use my current location' }));
    expect(await screen.findByRole('button', { name: 'Getting location…' })).toBeDisabled();
    await act(async () => { resolve(null); });
    await press;
    await waitFor(() => expect(screen.getByRole('button', { name: 'Use my current location' })).toBeEnabled());
  });

  it('shows no address when the lookup fails', async () => {
    reverse.mockRejectedValue(new Error('offline'));
    await open();
    await tapMap(3.14, 101.69);
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen());
    expect(screen.getByRole('button', { name: 'Pick location' })).toBeDisabled();
  });
});
