import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { CustomTimePicker } from '@/features/delivery/screens/CreateDeliveryScreen/components/CustomTimePicker';

const onConfirm = jest.fn();
const onCancel = jest.fn();
const open = (value: string) =>
  render(<CustomTimePicker visible value={value} onConfirm={onConfirm} onCancel={onCancel} />);
const turn = (wheel: string, actionName: 'increment' | 'decrement') =>
  fireEvent(screen.getByLabelText(wheel), 'accessibilityAction', { nativeEvent: { actionName } });
const done = () => fireEvent.press(screen.getByRole('button', { name: 'Done' }));

beforeEach(() => jest.clearAllMocks());

describe('CustomTimePicker', () => {
  it('can be set with a screen reader, one step at a time', async () => {
    await open('09:30');
    expect(screen.getByLabelText('Hour')).toHaveAccessibilityValue({ text: '09' });
    expect(screen.getByLabelText('Minute')).toHaveAccessibilityValue({ text: '30' });
    await turn('Hour', 'increment');
    await turn('Minute', 'decrement');
    expect(screen.getByLabelText('Hour')).toHaveAccessibilityValue({ text: '10' });
    await fireEvent.press(screen.getByRole('radio', { name: 'PM' }));
    await done();
    expect(onConfirm).toHaveBeenCalledWith('22:25');
  });

  it('stops at the ends of a wheel', async () => {
    await open('12:55');
    await turn('Hour', 'increment');
    await turn('Minute', 'increment');
    await done();
    expect(onConfirm).toHaveBeenCalledWith('12:55');
  });

  it('closes with the back button of the phone', async () => {
    await open('09:30');
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
