import React from 'react';
import { render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import RootLayout from '@/app/_layout';
import { useAppFonts } from '@/components/ui/useAppFonts';

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn().mockResolvedValue(true),
  hideAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-router', () => ({
  Stack: () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { View: V } = require('react-native');
    return <V testID="stack" />;
  },
  useRouter: () => ({ replace: jest.fn() }),
  useSegments: () => ['(tabs)'],
}));
jest.mock('@/components/ui/useAppFonts', () => ({ useAppFonts: jest.fn() }));
jest.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ isAuthenticated: true, isLoading: false }),
}));
jest.mock('@/features/notifications/PushRegistrar', () => ({ PushRegistrar: () => null }));

// The splash call has to be made as the module loads, before any test renders.
const preventedAtLoad = (SplashScreen.preventAutoHideAsync as jest.Mock).mock.calls.length;

beforeEach(() => {
  (SplashScreen.hideAsync as jest.Mock).mockClear();
});

describe('RootLayout', () => {
  it('keeps the native splash screen up from the moment the module loads', () => {
    expect(preventedAtLoad).toBe(1);
  });

  it('draws nothing, and does not hide the splash screen, until the fonts are ready', async () => {
    (useAppFonts as jest.Mock).mockReturnValue(false);
    await render(<RootLayout />);
    expect(screen.queryByText('Drovery')).toBeNull();
    expect(screen.queryByText('Drovery', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
  });

  it('hides the splash screen once, and shows the app, when the fonts are ready', async () => {
    (useAppFonts as jest.Mock).mockReturnValue(true);
    const view = await render(<RootLayout />);
    expect(screen.getByTestId('stack')).toBeOnTheScreen();
    expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
    await view.rerender(<RootLayout />);
    expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  });
});
