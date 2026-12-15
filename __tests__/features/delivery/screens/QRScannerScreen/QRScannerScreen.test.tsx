import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import { colors, radius } from '@/styles/common';
import { useRouter } from 'expo-router';
import { QRScannerScreen } from '@/features/delivery/screens/QRScannerScreen/QRScannerScreen';
import { workflowApi } from '@/features/delivery/services/workflowApi';

jest.mock('expo-status-bar', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react');
  const { View } = require('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  return { StatusBar: (props: object) => React.createElement(View, { testID: 'status-bar', ...props }) };
});

jest.mock('@/features/delivery/services/workflowApi', () => ({
  workflowApi: { validateQR: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const validateQR = workflowApi.validateQR as jest.Mock;
const scan = (data = 'payload') =>
  act(async () => {
    await screen.getByTestId('mock-camera').props.onBarcodeScanned({ data });
  });

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: true }, jest.fn()]);
});

describe('QRScannerScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, a named back button and the pointing hint', async () => {
    await render(<QRScannerScreen />);
    expect(screen.getByRole('header', { name: 'Scan QR code' })).toBeOnTheScreen();
    expect(screen.getByText("Point the camera at the sender's QR code")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('keeps the floating title on one line', async () => {
    await render(<QRScannerScreen />);
    expect(screen.getByRole('header', { name: 'Scan QR code' })).toHaveProp('numberOfLines', 1);
  });

  it('draws the title pill as a view so its shadow is not clipped on iOS', async () => {
    await render(<QRScannerScreen />);
    const pill = screen.getByRole('header', { name: 'Scan QR code' }).parent!;
    expect(pill).not.toBe(null);
    expect(StyleSheet.flatten(pill.props.style)).toMatchObject({
      backgroundColor: colors.white,
      minHeight: 44,
      borderRadius: radius.pill,
    });
    expect(StyleSheet.flatten(pill.props.style).overflow).toBeUndefined();
    expect(StyleSheet.flatten(pill.props.style).shadowOpacity).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByRole('header', { name: 'Scan QR code' }).props.style).overflow).toBeUndefined();
  });

  it('turns the status bar icons light over the camera, and not on the permission screen', async () => {
    const view = await render(<QRScannerScreen />);
    expect(screen.getByTestId('status-bar')).toHaveProp('style', 'light');
    await view.unmount();
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, jest.fn()]);
    await render(<QRScannerScreen />);
    expect(screen.queryByTestId('status-bar')).toBeNull();
  });

  // Behaviour that must survive
  it('validates the scanned code and leaves the screen when it is valid', async () => {
    validateQR.mockResolvedValue({ valid: true });
    await render(<QRScannerScreen />);
    await scan('abc');
    expect(validateQR).toHaveBeenCalledWith('abc');
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(screen.getByText('QR code verified')).toBeOnTheScreen();
  });

  it('shows the checking hint, and nothing green, while the server has not answered', async () => {
    let resolve: (v: { valid: boolean }) => void = () => {};
    validateQR.mockReturnValue(new Promise((r) => (resolve = r)));
    await render(<QRScannerScreen />);
    let pending: Promise<void>;
    await act(async () => {
      pending = screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'abc' });
    });
    expect(screen.getByText('Checking the QR code…')).toBeOnTheScreen();
    expect(screen.queryByText('QR code verified')).toBeNull();
    expect(screen.getByRole('button', { name: 'Scan again' })).toBeOnTheScreen();
    await act(async () => {
      resolve({ valid: true });
      await pending;
    });
    expect(screen.getByText('QR code verified')).toBeOnTheScreen();
    expect(validateQR).toHaveBeenCalledTimes(1);
  });

  it('tells the user when the code is not valid and lets them scan again', async () => {
    validateQR.mockResolvedValue({ valid: false });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<QRScannerScreen />);
    await scan();
    expect(alert).toHaveBeenCalledWith(
      'Invalid QR',
      'This QR code is not valid for this delivery.',
      expect.any(Array),
    );
    expect(screen.queryByText('QR code verified')).toBeNull();
    expect(screen.getByText('Checking the QR code…')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Scan again' }));
    expect(screen.getByText("Point the camera at the sender's QR code")).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('reports a failed validation', async () => {
    validateQR.mockRejectedValue(new Error('x'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<QRScannerScreen />);
    await scan();
    expect(alert).toHaveBeenCalledWith('Error', 'Failed to validate QR code.', expect.any(Array));
    expect(screen.queryByText('QR code verified')).toBeNull();
    expect(screen.getByText('Checking the QR code…')).toBeOnTheScreen();
    const buttons = alert.mock.calls[0][2] as { onPress?: () => void }[];
    await act(async () => buttons[0].onPress?.());
    expect(screen.getByText("Point the camera at the sender's QR code")).toBeOnTheScreen();
    alert.mockRestore();
  });

  // States the artboard omits
  it('asks for camera access when it is not granted', async () => {
    const request = jest.fn();
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, request]);
    await render(<QRScannerScreen />);
    expect(screen.getByText('Camera access required')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Allow camera' }));
    expect(request).toHaveBeenCalledTimes(1);
  });
});
