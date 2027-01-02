import Constants from 'expo-constants';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { AppMap, Text } from '@/components/ui';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { executionEnvironment: 'standalone', expoConfig: { extra: {} } },
  ExecutionEnvironment: { StoreClient: 'storeClient', Standalone: 'standalone' },
}));
const build = Constants as { executionEnvironment: string; expoConfig: { extra: Record<string, unknown> } };

const before = Platform.OS;
afterEach(() => {
  Platform.OS = before;
});
const open = async (os: typeof Platform.OS, hasMapsKey?: boolean, environment = 'standalone') => {
  Platform.OS = os;
  build.expoConfig.extra = { hasMapsKey };
  build.executionEnvironment = environment;
  await render(
    <AppMap style={{ height: 200 }}>
      <Text>A marker</Text>
    </AppMap>,
  );
};

describe('AppMap', () => {
  it.each([
    ['a build with a key', 'android', true, 'standalone'],
    ['a build from before it said so', 'android', undefined, 'standalone'],
    ['Expo Go, which has a key of its own', 'android', false, 'storeClient'],
    ['iOS, which needs none', 'ios', false, 'standalone'],
  ] as const)('is a map in %s', async (_what, os, hasMapsKey, environment) => {
    await open(os, hasMapsKey, environment);
    expect(screen.getByTestId('mock-map-view')).toBeOnTheScreen();
    expect(screen.getByText('A marker')).toBeOnTheScreen();
  });

  it('is a plain surface of the same size on Android without a key, which would close the app', async () => {
    await open('android', false);
    expect(screen.queryByTestId('mock-map-view')).toBeNull();
    const text = screen.getByText('There is no map in this build of the app.');
    expect(StyleSheet.flatten(text.parent!.props.style).height).toBe(200);
  });
});
