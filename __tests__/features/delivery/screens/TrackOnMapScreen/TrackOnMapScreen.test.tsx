import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TrackOnMapScreen } from '@/features/delivery/screens/TrackOnMapScreen/TrackOnMapScreen';
import { useDeliveryTracking } from '@/features/delivery/hooks/useDeliveryTracking';
import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { formatWireTime } from '@/features/delivery/utils/pickupDateTime';

jest.mock('@/features/delivery/hooks/useDeliveryTracking', () => ({ useDeliveryTracking: jest.fn() }));

// A map whose ref exposes fitToCoordinates, so the recenter button can be observed.
const mockFitToCoordinates = jest.fn();
jest.mock('react-native-maps', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react');
  const { View } = require('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  class MockMapView extends React.Component<any> {
    fitToCoordinates = mockFitToCoordinates;
    render() {
      return React.createElement(View, { testID: 'mock-map-view', onMapReady: this.props.onMapReady }, this.props.children);
    }
  }
  const Pass = (testID: string) => {
    const Part = (props: any) => React.createElement(View, { testID, ...props }, props.children);
    Part.displayName = testID;
    return Part;
  };
  return {
    __esModule: true,
    default: MockMapView,
    Marker: Pass('mock-marker'),
    MarkerAnimated: Pass('mock-marker-animated'),
    Polyline: Pass('mock-polyline'),
    PROVIDER_DEFAULT: 'default',
    AnimatedRegion: class {
      timing() {
        return { start: jest.fn() };
      }
    },
  };
});

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn(), dismissTo: jest.fn() };

/** Today at this time, the way the server sends an arrival. */
function todayAt(hours: number, minutes: number): string {
  const date = new Date();
  date.setHours(hours, minutes, 9, 0);
  return date.toISOString();
}

const delivery = {
  id: 'd-1',
  trackingId: 'A3F9C1B2',
  status: 'IN_TRANSIT',
  fromAddress: 'Jl. Contoh Asal No. 21',
  toAddress: 'Jl. Contoh Tujuan No. 7',
  fromLat: -6.9,
  fromLng: 107.6,
  toLat: -6.92,
  toLng: 107.61,
  receiver: 'Raka Contoh',
  pickupDate: `${jakartaTime().date}T00:00:00.000Z`,
  pickupTime: '09:00',
  tracking: {
    droneLat: -6.9173,
    droneLng: 107.609,
    droneStatus: 'In flight',
    eta: todayAt(11, 0),
  },
};

function mockTracking(overrides: Record<string, unknown> | null = {}) {
  (useDeliveryTracking as jest.Mock).mockReturnValue({
    data: overrides === null ? null : { ...delivery, ...overrides },
    loading: overrides === null,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'd-1' });
  mockTracking();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('TrackOnMapScreen', () => {
  // What the restyle introduces
  it('names the screen and its two map buttons', async () => {
    await render(<TrackOnMapScreen />);
    expect(screen.getByRole('header', { name: 'Track on map' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('recenters the map on the route', async () => {
    await render(<TrackOnMapScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Recenter map' }));
    expect(mockFitToCoordinates).toHaveBeenCalledWith(
      [
        { latitude: -6.9, longitude: 107.6 },
        { latitude: -6.92, longitude: 107.61 },
      ],
      expect.objectContaining({ animated: true }),
    );
  });

  it('shows the status, the arrival and the receiver in the panel', async () => {
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('In Transit')).toBeOnTheScreen();
    expect(screen.getByText('Live')).toBeOnTheScreen();
    expect(screen.getByText('ID A3F9C1B2')).toBeOnTheScreen();
    expect(screen.getByText('Arrives by')).toBeOnTheScreen();
    expect(screen.getByText('11:00 AM')).toBeOnTheScreen();
    expect(screen.getByText('Receiver')).toBeOnTheScreen();
    expect(screen.getByText('Raka Contoh')).toBeOnTheScreen();
  });

  it('shows the route and the drone readings', async () => {
    await render(<TrackOnMapScreen />);
    expect(screen.getByTestId('route-connector', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('From')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Asal No. 21')).toBeOnTheScreen();
    expect(screen.getByText('To')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Contoh Tujuan No. 7')).toBeOnTheScreen();
    expect(screen.getByText('Drone status')).toBeOnTheScreen();
    expect(screen.getByText('In flight')).toBeOnTheScreen();
    expect(screen.getByText('Drone position')).toBeOnTheScreen();
    expect(screen.getByText('6.9173° S, 107.6090° E')).toBeOnTheScreen();
  });

  it('opens the delivery details', async () => {
    await render(<TrackOnMapScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'View details' }));
    // Back to the detail screen underneath when there is one; opens it otherwise.
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });
    expect(router.push).not.toHaveBeenCalled();
  });

  it('asks for the code when the drone has arrived', async () => {
    mockTracking({ status: 'AWAITING_HANDOFF' });
    await render(<TrackOnMapScreen />);
    expect(screen.queryByRole('button', { name: 'View details' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Enter code' }));
    expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });
  });

  it('shows the arrival in the same clock as every other time in the app', async () => {
    mockTracking({ tracking: { ...delivery.tracking, eta: todayAt(14, 5) } });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('02:05 PM')).toBeOnTheScreen();
  });

  it('shows the pickup, and calls it that, when the tracking has no arrival', async () => {
    mockTracking({ pickupTime: '14:30', tracking: { ...delivery.tracking, eta: null } });
    await render(<TrackOnMapScreen />);
    // The map also names its pickup marker, but not as text.
    expect(screen.getByText('Pickup')).toBeOnTheScreen();
    expect(screen.getByText(formatWireTime('14:30'))).toBeOnTheScreen();
    expect(screen.queryByText('Arrives by')).toBeNull();
  });

  it('shows an unrecognised pickup time as it is', async () => {
    mockTracking({ pickupTime: 'soon', tracking: { ...delivery.tracking, eta: null } });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('soon')).toBeOnTheScreen();
  });

  describe('map fit', () => {
    const measurePanel = async (height: number) => {
      await fireEvent(screen.getByTestId('track-map-panel'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 390, height } },
      });
    };
    const lastBottom = () => mockFitToCoordinates.mock.calls.at(-1)[1].edgePadding.bottom;

    it('keeps 280 under the route until the panel has been measured', async () => {
      await render(<TrackOnMapScreen />);
      await fireEvent.press(screen.getByRole('button', { name: 'Recenter map' }));
      expect(lastBottom()).toBe(280);
    });

    it('recenters with the measured panel height plus 24 below the route', async () => {
      await render(<TrackOnMapScreen />);
      await measurePanel(410);
      await fireEvent.press(screen.getByRole('button', { name: 'Recenter map' }));
      expect(lastBottom()).toBe(434);
    });

    it('fits the route above the measured panel when the map is ready', async () => {
      jest.useFakeTimers();
      try {
        await render(<TrackOnMapScreen />);
        await measurePanel(410);
        await fireEvent(screen.getByTestId('mock-map-view'), 'mapReady');
        await act(async () => {
          jest.advanceTimersByTime(400);
        });
        expect(mockFitToCoordinates).toHaveBeenCalledTimes(1);
        expect(lastBottom()).toBe(434);
      } finally {
        jest.useRealTimers();
      }
    });
  });

  it('keeps long addresses to two lines each', async () => {
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('Jl. Contoh Asal No. 21')).toHaveProp('numberOfLines', 2);
    expect(screen.getByText('Jl. Contoh Tujuan No. 7')).toHaveProp('numberOfLines', 2);
  });

  it('keeps the title to one line', async () => {
    await render(<TrackOnMapScreen />);
    expect(screen.getByRole('header', { name: 'Track on map' })).toHaveProp('numberOfLines', 1);
  });

  // Behaviour that must survive
  it('marks pickup, drop-off and the drone on the map', async () => {
    await render(<TrackOnMapScreen />);
    const markers = screen.getAllByTestId('mock-marker');
    expect(markers.map((m) => m.props.title)).toEqual(['Pickup', 'Drop-off']);
    expect(markers[0].props.coordinate).toEqual({ latitude: -6.9, longitude: 107.6 });
    expect(markers[1].props.coordinate).toEqual({ latitude: -6.92, longitude: 107.61 });
    expect(screen.getByTestId('mock-marker-animated')).toBeOnTheScreen();
  });

  // States the artboard omits
  it('shows no Live chip and no arrival time once the delivery is settled', async () => {
    mockTracking({ status: 'DELIVERED' });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('Delivered')).toBeOnTheScreen();
    expect(screen.queryByText('Live')).toBeNull();
    expect(screen.getByText('—')).toBeOnTheScreen();
  });

  it('says Loading until the delivery arrives', async () => {
    mockTracking(null);
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('Loading')).toBeOnTheScreen();
    expect(screen.queryByText('Live')).toBeNull();
    expect(screen.getByRole('button', { name: 'View details' })).toBeOnTheScreen();
  });

  it('leaves out the drone position until the drone has reported one', async () => {
    mockTracking({ tracking: { droneLat: null, droneLng: null, droneStatus: 'Preparing', eta: null } });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText('Preparing')).toBeOnTheScreen();
    expect(screen.queryByText('Drone position')).toBeNull();
  });

  it('keeps the panel clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<TrackOnMapScreen />);
    const panel = screen.getByTestId('track-map-panel');
    expect(StyleSheet.flatten(panel.props.style).paddingBottom).toBe(44);
  });
});
