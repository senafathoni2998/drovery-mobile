import React from 'react';
import { Platform } from 'react-native';
import { render } from '@testing-library/react-native';
import TabLayout from '@/app/(tabs)/_layout';

const mockScreens: { name: string; options: Record<string, unknown> }[] = [];
jest.mock('expo-router', () => {
  const Tabs = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  Tabs.Screen = function MockScreen(props: { name: string; options: Record<string, unknown> }) {
    mockScreens.push(props);
    return null;
  };
  return { Tabs };
});

beforeEach(() => {
  mockScreens.length = 0;
});

describe('tab layout', () => {
  it('gives each tab its position on iOS, which the function label no longer provides', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await render(<TabLayout />);
    expect(mockScreens.map((s) => s.options.tabBarAccessibilityLabel)).toEqual([
      'Home, tab, 1 of 3',
      'Delivery, tab, 2 of 3',
      'Profile, tab, 3 of 3',
    ]);
  });

  it('leaves the label to the system on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    await render(<TabLayout />);
    expect(mockScreens).toHaveLength(3);
    expect(mockScreens.map((s) => s.options.tabBarAccessibilityLabel)).toEqual([undefined, undefined, undefined]);
  });
});
