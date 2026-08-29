// Manual mock for expo-location. Adjacent to node_modules, so Jest applies it
// automatically for this Node module — no jest.mock() call needed.
//
// Every function is a bare jest.fn() with no default implementation: tests must
// state what the device does. That is deliberate — the interesting cases here
// are the failure ones (permission denied, location services off, no GPS fix),
// and a convenient "happy" default would let a test pass without ever saying
// which of those it was exercising.

export enum Accuracy {
  Lowest = 1,
  Low = 2,
  Balanced = 3,
  High = 4,
  Highest = 5,
  BestForNavigation = 6,
}

export const requestForegroundPermissionsAsync = jest.fn();
export const getForegroundPermissionsAsync = jest.fn();
export const getCurrentPositionAsync = jest.fn();
