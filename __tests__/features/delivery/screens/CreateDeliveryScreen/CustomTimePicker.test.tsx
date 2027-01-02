import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { setLanguage } from '@/i18n';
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

  describe('in Indonesian', () => {
    beforeEach(() => setLanguage('id'));
    afterEach(() => setLanguage('en'));
    const selesai = () => fireEvent.press(screen.getByRole('button', { name: 'Selesai' }));

    it('counts to 24, without AM and PM', async () => {
      await open('21:30');
      expect(screen.getByLabelText('Jam')).toHaveAccessibilityValue({ text: '21' });
      expect(screen.queryByRole('radio')).toBeNull();
      await turn('Jam', 'increment');
      await selesai();
      expect(onConfirm).toHaveBeenCalledWith('22:30');
    });

    it('has a midnight', async () => {
      await open('00:05');
      expect(screen.getByLabelText('Jam')).toHaveAccessibilityValue({ text: '00' });
      await selesai();
      expect(onConfirm).toHaveBeenCalledWith('00:05');
    });
  });

  it('closes with the back button of the phone', async () => {
    await open('09:30');
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
