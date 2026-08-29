import * as Location from 'expo-location';
import { getCurrentCoordsSafely } from '@/features/delivery/utils/currentLocation';

const requestPerm = Location.requestForegroundPermissionsAsync as jest.Mock;
const getPosition = Location.getCurrentPositionAsync as jest.Mock;

const GRANTED = { status: 'granted' };
const DENIED = { status: 'denied' };
const POSITION = { coords: { latitude: -6.1751, longitude: 106.8272 } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getCurrentCoordsSafely', () => {
  it('returns the coordinates when permission is granted and a fix is available', async () => {
    requestPerm.mockResolvedValue(GRANTED);
    getPosition.mockResolvedValue(POSITION);

    await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toEqual({
      latitude: -6.1751,
      longitude: 106.8272,
    });
  });

  it('passes the requested accuracy through to expo-location', async () => {
    requestPerm.mockResolvedValue(GRANTED);
    getPosition.mockResolvedValue(POSITION);

    await getCurrentCoordsSafely(Location.Accuracy.High);

    expect(getPosition).toHaveBeenCalledWith({ accuracy: Location.Accuracy.High });
  });

  it('returns null without asking for a position when permission is denied', async () => {
    requestPerm.mockResolvedValue(DENIED);

    await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toBeNull();
    expect(getPosition).not.toHaveBeenCalled();
  });

  // The defect this function exists to fix. On a device with location services
  // switched off, indoors with no GPS fix, or on a fresh emulator with no
  // coordinates set, getCurrentPositionAsync REJECTS. The call site that used
  // to inline this ran inside an unawaited async IIFE with no catch, so the
  // rejection escaped as an unhandled promise rejection.
  it('returns null when the position request rejects', async () => {
    requestPerm.mockResolvedValue(GRANTED);
    getPosition.mockRejectedValue(
      new Error('Location provider is unavailable. Make sure that location services are enabled'),
    );

    await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toBeNull();
  });

  it('returns null when the permission request itself rejects', async () => {
    requestPerm.mockRejectedValue(new Error('permission subsystem unavailable'));

    await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toBeNull();
    expect(getPosition).not.toHaveBeenCalled();
  });

  it('returns null rather than throwing when the position payload is malformed', async () => {
    requestPerm.mockResolvedValue(GRANTED);
    getPosition.mockResolvedValue({});

    await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toBeNull();
  });

  // Guards the contract the callers depend on: they neither await in a try
  // block nor attach a .catch(), so a rejection here would be unhandled.
  it('never rejects, whatever expo-location does', async () => {
    const failures = [
      () => requestPerm.mockRejectedValue(new Error('boom')),
      () => {
        requestPerm.mockResolvedValue(GRANTED);
        getPosition.mockRejectedValue(new Error('boom'));
      },
      () => {
        requestPerm.mockResolvedValue(undefined);
      },
    ];

    for (const setUpFailure of failures) {
      jest.clearAllMocks();
      setUpFailure();
      await expect(getCurrentCoordsSafely(Location.Accuracy.Balanced)).resolves.toBeNull();
    }
  });
});
