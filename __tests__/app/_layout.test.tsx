import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import RootLayout, { ErrorBoundary } from '@/app/_layout';
import { useAppFonts } from '@/components/ui/useAppFonts';
import { onNotificationTap } from '@/services/notifications/push';

const mockReplace = jest.fn();
const mockNavigate = jest.fn();
let mockSegments = ['(tabs)'];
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
    const { View: V } = require('react-native');
    return <V testID="stack" />;
  },
  useRouter: () => ({ replace: mockReplace, navigate: mockNavigate }),
  useSegments: () => mockSegments,
}));
jest.mock('@/components/ui/useAppFonts', () => ({ useAppFonts: jest.fn() }));
jest.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => mockAuth,
}));
jest.mock('@/contexts/LanguageContext', () => ({
  LanguageProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/profile/components/LanguageSync', () => ({ LanguageSync: () => null }));
jest.mock('@/features/notifications/PushRegistrar', () => ({ PushRegistrar: () => null }));
jest.mock('@/services/notifications/push', () => ({ onNotificationTap: jest.fn(() => jest.fn()) }));

// The splash call has to be made as the module loads, before any test renders.
const preventedAtLoad = (SplashScreen.preventAutoHideAsync as jest.Mock).mock.calls.length;

beforeEach(() => {
  (SplashScreen.hideAsync as jest.Mock).mockClear();
  mockReplace.mockClear();
  mockNavigate.mockClear();
  (onNotificationTap as jest.Mock).mockClear();
  mockSegments = ['(tabs)'];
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

  describe('a notification that is tapped', () => {
    beforeEach(() => (useAppFonts as jest.Mock).mockReturnValue(true));
    const tap = (data: unknown) => (onNotificationTap as jest.Mock).mock.calls[0][0](data);

    it('opens the delivery it is about', async () => {
      await render(<RootLayout />);
      tap({ deliveryId: 'd-1', status: 'AWAITING_HANDOFF' });
      expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });
    });

    it.each([undefined, null, {}, { deliveryId: 7 }])('only opens the app when it is about %j', async (data) => {
      await render(<RootLayout />);
      tap(data);
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('waits until the app has found its first screen', async () => {
      // Otherwise the way back from the delivery would lead to the empty start screen.
      mockSegments = [];
      const view = await render(<RootLayout />);
      expect(onNotificationTap).not.toHaveBeenCalled();
      mockSegments = ['(tabs)'];
      await view.rerender(<RootLayout />);
      expect(onNotificationTap).toHaveBeenCalledTimes(1);
    });

    it('waits for somebody to sign in', async () => {
      mockAuth.isAuthenticated = false;
      await render(<RootLayout />);
      expect(onNotificationTap).not.toHaveBeenCalled();
    });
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

describe('a screen that fails', () => {
  it('leaves the app open, and leads back to Home', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const retry = jest.fn().mockResolvedValue(undefined);
    const error = new Error('broken link');
    await render(<ErrorBoundary error={error} retry={retry} />);
    expect(screen.getByText('Something went wrong')).toBeOnTheScreen();
    expect(log).toHaveBeenCalledWith(error);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Home' }));
    // Away from it first: with the same link it would only fail again.
    expect(mockReplace.mock.invocationCallOrder[0]).toBeLessThan(retry.mock.invocationCallOrder[0]);
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    log.mockRestore();
  });
});
