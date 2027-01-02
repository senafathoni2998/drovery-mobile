import React from 'react';
import { View } from 'react-native';

export const CameraView = (props: any) =>
  React.createElement(View, { testID: 'mock-camera', ...props }, props.children);

// One and the same function each time, as in the real hook.
const mockRequest = jest.fn();
const mockCheck = jest.fn();
export const useCameraPermissions = jest.fn(() => [{ granted: true }, mockRequest, mockCheck]);
