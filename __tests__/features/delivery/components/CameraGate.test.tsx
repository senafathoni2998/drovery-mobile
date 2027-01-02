import React from 'react';
import { Linking, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useCameraPermissions } from 'expo-camera';
import { CameraGate } from '@/features/delivery/components/CameraGate';
import { useInView } from '@/hooks/useInView';

jest.mock('@/hooks/useInView', () => ({ useInView: jest.fn() }));

const request = jest.fn();
const check = jest.fn();
const allow = (permission: unknown) =>
  (useCameraPermissions as jest.Mock).mockReturnValue([permission, request, check]);
const Gate = () => (
  <CameraGate reason="scan a code">
    <Text>The camera</Text>
  </CameraGate>
);

beforeEach(() => {
  jest.clearAllMocks();
  (useInView as jest.Mock).mockReturnValue(true);
});

describe('CameraGate', () => {
  it('shows what needs the camera once it may', async () => {
    allow({ granted: true, status: 'granted' });
    await render(<Gate />);
    expect(screen.getByText('The camera')).toBeOnTheScreen();
    expect(request).not.toHaveBeenCalled();
  });

  it('shows nothing while it does not know', async () => {
    allow(null);
    await render(<Gate />);
    expect(screen.queryByText('The camera')).toBeNull();
    expect(screen.queryByText('Camera access required')).toBeNull();
  });

  it('asks at once the first time, and not again by itself', async () => {
    allow({ granted: false, status: 'undetermined', canAskAgain: true });
    const { rerender } = await render(<Gate />);
    expect(request).toHaveBeenCalledTimes(1);
    await rerender(<Gate />);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('asks again with a button, as long as the phone still asks', async () => {
    allow({ granted: false, status: 'denied', canAskAgain: true });
    await render(<Gate />);
    expect(screen.getByText('Allow camera access to scan a code.')).toBeOnTheScreen();
    expect(request).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Allow camera' }));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('opens the settings once the phone does not ask any more, and looks again after that', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    allow({ granted: false, status: 'denied', canAskAgain: false });
    const { rerender } = await render(<Gate />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open settings' }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(request).not.toHaveBeenCalled();
    check.mockClear();
    (useInView as jest.Mock).mockReturnValue(false);
    await rerender(<Gate />);
    (useInView as jest.Mock).mockReturnValue(true);
    await rerender(<Gate />);
    expect(check).toHaveBeenCalledTimes(1);
    openSettings.mockRestore();
  });
});
