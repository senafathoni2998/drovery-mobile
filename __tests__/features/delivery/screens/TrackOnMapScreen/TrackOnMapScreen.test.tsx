import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TrackOnMapScreen } from '@/features/delivery/screens/TrackOnMapScreen/TrackOnMapScreen';
import { useDeliveryTracking } from '@/features/delivery/hooks/useDeliveryTracking';
import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { formatWireTime } from '@/features/delivery/utils/pickupDateTime';
import { SERVICE_REGION } from '@/features/delivery/utils/serviceRegion';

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
      const { onMapReady, initialRegion } = this.props;
      return React.createElement(View, { testID: 'mock-map-view', onMapReady, initialRegion }, this.props.children);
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

const refetch = jest.fn();

function mockTracking(
  overrides: Record<string, unknown> | null = {},
  state: Record<string, unknown> = {},
) {
  (useDeliveryTracking as jest.Mock).mockReturnValue({
    data: overrides === null ? null : { ...delivery, ...overrides },
    loading: overrides === null,
    error: null,
    refetch,
    ...state,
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

  describe('where the map opens', () => {
    it('opens on the delivery, and not before it knows where that is', async () => {
      mockTracking(null);
      const { rerender } = await render(<TrackOnMapScreen />);
      // A map keeps the first place it was given. It used to open on another city.
      expect(screen.queryByTestId('mock-map-view')).toBeNull();
      mockTracking({ fromLat: -6.17, fromLng: 106.82, toLat: -6.27, toLng: 106.8 });
      await rerender(<TrackOnMapScreen />);
      const { initialRegion } = screen.getByTestId('mock-map-view').props;
      expect(initialRegion.latitude).toBeCloseTo(-6.22);
      expect(initialRegion.longitude).toBeCloseTo(106.81);
      // Wide enough for both ends.
      expect(initialRegion.latitudeDelta).toBeGreaterThan(0.1);
    });

    it('opens on the service area for a delivery without a place, and marks nothing', async () => {
      mockTracking({ fromLat: null, fromLng: null, toLat: null, toLng: null, tracking: null });
      await render(<TrackOnMapScreen />);
      expect(screen.getByTestId('mock-map-view').props.initialRegion).toEqual(SERVICE_REGION);
      expect(screen.queryByTestId('mock-marker')).toBeNull();
      expect(screen.queryByTestId('mock-polyline')).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: 'Recenter map' }));
      expect(mockFitToCoordinates).not.toHaveBeenCalled();
    });

    it('does not show the delivery that was open before', async () => {
      mockTracking({ id: 'd-0', trackingId: 'OTHER000' });
      await render(<TrackOnMapScreen />);
      expect(screen.queryByText('ID OTHER000')).toBeNull();
      expect(screen.queryByTestId('mock-map-view')).toBeNull();
    });
  });

  describe('a delivery without a drone yet', () => {
    const planned = { status: 'SCHEDULED', tracking: { droneLat: null, droneLng: null, droneStatus: null, eta: null } };

    it('is not live, and has no drone on the map', async () => {
      mockTracking(planned);
      await render(<TrackOnMapScreen />);
      expect(screen.queryByText('Live')).toBeNull();
      // It used to hang halfway between the two addresses.
      expect(screen.queryByTestId('mock-marker-animated')).toBeNull();
      const lines = screen.getAllByTestId('mock-polyline');
      expect(lines).toHaveLength(1);
      expect(lines[0].props.coordinates).toEqual([
        { latitude: -6.9, longitude: 107.6 },
        { latitude: -6.92, longitude: 107.61 },
      ]);
    });
  });

  it('draws the drone at the equator as well', async () => {
    mockTracking({ tracking: { ...delivery.tracking, droneLat: 0, droneLng: 0 } });
    await render(<TrackOnMapScreen />);
    expect(screen.getByTestId('mock-marker-animated')).toBeOnTheScreen();
    expect(screen.getByText('Live')).toBeOnTheScreen();
  });

  it('says so when the delivery cannot be loaded', async () => {
    mockTracking(null, { error: 'No connection' });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText("Couldn't load this delivery")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('says that it may be out of date when it cannot be refreshed', async () => {
    mockTracking({}, { error: 'No connection' });
    await render(<TrackOnMapScreen />);
    expect(screen.getByText("Couldn't refresh this delivery. This may be out of date.")).toBeOnTheScreen();
    expect(screen.getByText('Raka Contoh')).toBeOnTheScreen();
  });
});
