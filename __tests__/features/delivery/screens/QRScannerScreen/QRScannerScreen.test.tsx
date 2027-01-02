import React from 'react';
import { StyleSheet } from 'react-native';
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
  (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: true }, jest.fn(), jest.fn()]);
});

describe('QRScannerScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, a named back button and the pointing hint', async () => {
    await render(<QRScannerScreen />);
    expect(screen.getByRole('header', { name: 'Scan QR code' })).toBeOnTheScreen();
    expect(screen.getByText('Point the camera at the QR code of a delivery')).toBeOnTheScreen();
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
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, jest.fn(), jest.fn()]);
    await render(<QRScannerScreen />);
    expect(screen.queryByTestId('status-bar')).toBeNull();
  });

  // Behaviour that must survive
  it('opens the delivery that the code belongs to', async () => {
    validateQR.mockResolvedValue({ valid: true, deliveryId: 'd-1' });
    await render(<QRScannerScreen />);
    await scan('abc');
    expect(validateQR).toHaveBeenCalledWith('abc');
    // In place of the scanner: Back does not lead to the camera.
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/delivery-detail', params: { id: 'd-1' } });
  });

  it('asks the server once, however often the camera sees the code', async () => {
    let answer!: (value: unknown) => void;
    validateQR.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    await render(<QRScannerScreen />);
    await act(async () => void screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'abc' }));
    expect(screen.getByText('Checking the QR code…')).toBeOnTheScreen();
    await act(async () => void screen.getByTestId('mock-camera').props.onBarcodeScanned({ data: 'abc' }));
    await act(async () => answer({ valid: true, deliveryId: 'd-1' }));
    expect(validateQR).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another code', { valid: false, reason: 'bad_signature' }, 'This is not the QR code of a Drovery delivery.'],
    ['an old code', { valid: false, reason: 'expired' }, 'This QR code is too old. Ask for a new one.'],
    ['no answer', new Error('No connection'), 'No connection'],
  ])('says what is wrong with %s, and scans again', async (_what, answer, problem) => {
    if (answer instanceof Error) validateQR.mockRejectedValue(answer);
    else validateQR.mockResolvedValue(answer);
    await render(<QRScannerScreen />);
    await scan();
    expect(screen.getByText(problem)).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
    // Not by itself: the camera still sees the same code.
    await scan();
    expect(validateQR).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Scan again' }));
    expect(screen.getByText('Point the camera at the QR code of a delivery')).toBeOnTheScreen();
    await scan();
    expect(validateQR).toHaveBeenCalledTimes(2);
  });

  // States the artboard omits
  it('asks for camera access when it is not granted, and has a way back', async () => {
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, jest.fn(), jest.fn()]);
    await render(<QRScannerScreen />);
    expect(screen.getByText('Camera access required')).toBeOnTheScreen();
    expect(screen.queryByTestId('mock-camera')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});
