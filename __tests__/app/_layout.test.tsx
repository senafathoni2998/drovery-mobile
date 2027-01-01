import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import RootLayout from '@/app/_layout';
import { useAppFonts } from '@/components/ui/useAppFonts';

const mockReplace = jest.fn();
const mockAuth = {
  isAuthenticated: true,
  isLoading: false,
  isUnreachable: false,
  restoreSession: jest.fn().mockResolvedValue(undefined),
  logout: jest.fn(),
};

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
  useRouter: () => ({ replace: mockReplace }),
  useSegments: () => ['(tabs)'],
}));
jest.mock('@/components/ui/useAppFonts', () => ({ useAppFonts: jest.fn() }));
jest.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => mockAuth,
}));
jest.mock('@/features/notifications/PushRegistrar', () => ({ PushRegistrar: () => null }));

// The splash call has to be made as the module loads, before any test renders.
const preventedAtLoad = (SplashScreen.preventAutoHideAsync as jest.Mock).mock.calls.length;

beforeEach(() => {
  (SplashScreen.hideAsync as jest.Mock).mockClear();
  mockReplace.mockClear();
  Object.assign(mockAuth, { isAuthenticated: true, isUnreachable: false });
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

  it('sends somebody without a session to the login screen', async () => {
    (useAppFonts as jest.Mock).mockReturnValue(true);
    mockAuth.isAuthenticated = false;
    await render(<RootLayout />);
    expect(mockReplace).toHaveBeenCalledWith('/login');
  });

  it('stays out of the login screen while a stored session cannot be checked', async () => {
    (useAppFonts as jest.Mock).mockReturnValue(true);
    Object.assign(mockAuth, { isAuthenticated: false, isUnreachable: true });
    await render(<RootLayout />);

    expect(screen.getByText("Couldn't reach Drovery")).toBeOnTheScreen();
    expect(screen.queryByTestId('stack')).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
    expect(mockAuth.logout).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(mockAuth.restoreSession).toHaveBeenCalledTimes(1);
  });
});
