import React from 'react';
import { Alert, Platform, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import { colors, radius } from '@/styles/common';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ProofCaptureScreen } from '@/features/delivery/screens/ProofCaptureScreen/ProofCaptureScreen';
import { proofApi } from '@/features/delivery/services/proofApi';

jest.mock('expo-status-bar', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react');
  const { View } = require('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */
  return { StatusBar: (props: object) => React.createElement(View, { testID: 'status-bar', ...props }) };
});

jest.mock('@/features/delivery/services/proofApi', () => ({ proofApi: { submit: jest.fn() } }));
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  getCurrentPositionAsync: jest.fn(),
}));

const mockTakePicture = jest.fn();
const mockCamera = jest.fn();
jest.mock('expo-camera', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef((props: object, ref: React.Ref<unknown>) => {
    React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
    mockCamera(props);
    return React.createElement(View, props);
  });
  CameraView.displayName = 'CameraView';
  return {
    CameraView,
    useCameraPermissions: jest.fn(),
  };
});

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const submit = proofApi.submit as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ id: 'D-1' });
  (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: true }, jest.fn()]);
  mockTakePicture.mockResolvedValue({ base64: 'abc' });
  submit.mockResolvedValue(undefined);
});

describe('ProofCaptureScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, a named back button and the instruction', async () => {
    await render(<ProofCaptureScreen />);
    expect(screen.getByRole('header', { name: 'Delivery photo' })).toBeOnTheScreen();
    expect(screen.getByText('Photograph the delivered package as proof of delivery')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('names the shutter button', async () => {
    await render(<ProofCaptureScreen />);
    expect(screen.getByRole('button', { name: 'Take photo' })).toBeOnTheScreen();
  });

  it('keeps the floating title on one line', async () => {
    await render(<ProofCaptureScreen />);
    expect(screen.getByRole('header')).toHaveProp('numberOfLines', 1);
  });

  it('draws the title pill as a view so its shadow is not clipped on iOS', async () => {
    await render(<ProofCaptureScreen />);
    const pill = screen.getByRole('header', { name: 'Delivery photo' }).parent!;
    expect(pill).not.toBe(null);
    expect(StyleSheet.flatten(pill.props.style)).toMatchObject({
      backgroundColor: colors.white,
      minHeight: 44,
      borderRadius: radius.pill,
    });
    expect(StyleSheet.flatten(pill.props.style).overflow).toBeUndefined();
    expect(StyleSheet.flatten(pill.props.style).shadowOpacity).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByRole('header', { name: 'Delivery photo' }).props.style).overflow).toBeUndefined();
  });

  it('turns the status bar icons light over the camera, and not on the permission screen', async () => {
    const view = await render(<ProofCaptureScreen />);
    expect(screen.getByTestId('status-bar')).toHaveProp('style', 'light');
    await view.unmount();
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, jest.fn()]);
    await render(<ProofCaptureScreen />);
    expect(screen.queryByTestId('status-bar')).toBeNull();
  });

  // Behaviour that must survive
  it('takes the picture, submits it for the delivery and leaves', async () => {
    await render(<ProofCaptureScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith('D-1', { photoBase64: 'abc', lat: undefined, lng: undefined }),
    );
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  // The server takes 1 MB, and a photo in full size is several times that.
  it.each([
    ['ios', '1280x720'],
    ['android', '1280x960'],
  ] as const)('takes a photo that is small enough to send (%s)', async (os, pictureSize) => {
    const platform = jest.replaceProperty(Platform, 'OS', os);
    await render(<ProofCaptureScreen />);
    platform.restore();
    expect(mockCamera).toHaveBeenCalledWith(expect.objectContaining({ pictureSize }));
    await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
    expect(mockTakePicture).toHaveBeenCalledWith({ base64: true, quality: 0.6 });
  });

  it('reports a failed upload and stays on the screen', async () => {
    submit.mockRejectedValue(new Error('x'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<ProofCaptureScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Take photo' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith('Upload failed', "Couldn't save the photo. Please try again."),
    );
    expect(router.back).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  // States the artboard omits
  it('asks for camera access when it is not granted', async () => {
    const request = jest.fn();
    (useCameraPermissions as jest.Mock).mockReturnValue([{ granted: false }, request]);
    await render(<ProofCaptureScreen />);
    expect(screen.getByText('Camera access required')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Allow camera' }));
    expect(request).toHaveBeenCalledTimes(1);
  });
});
