import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RepeatDeliveryScreen } from '@/features/recurring/screens/RepeatDeliveryScreen';
import { recurringApi } from '@/features/recurring/services/recurringApi';
import { jakartaTime } from '@/features/delivery/utils/jakartaTime';
import { ApiError } from '@/services/api/apiClient';

jest.mock('@/features/recurring/services/recurringApi', () => ({ recurringApi: { create: jest.fn() } }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
const create = recurringApi.create as jest.Mock;
const params = {
  from: 'Jl. Contoh Asal No. 21',
  to: 'Jl. Contoh Tujuan No. 7',
  receiver: 'Raka Contoh',
  receiverPhone: '081234567890',
  packages: 'Aspirin',
  packageSize: 'Medium',
  packageWeight: '0.7',
  packageTypes: '["document"]',
  pickupTime: '09:30',
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const today = new Date(`${jakartaTime().date}T00:00:00Z`).getUTCDay();
const save = () => fireEvent.press(screen.getByRole('button', { name: 'Start repeating' }));

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue(params);
  create.mockResolvedValue({});
});

describe('RepeatDeliveryScreen', () => {
  it('orders the same every day, and then shows all that repeats', async () => {
    await render(<RepeatDeliveryScreen />);
    expect(screen.getByText('Aspirin')).toBeOnTheScreen();
    await save();
    expect(create).toHaveBeenCalledWith({
      freq: 'DAILY',
      timeOfDay: '09:30',
      fromAddress: params.from,
      toAddress: params.to,
      receiver: 'Raka Contoh',
      receiverPhone: '081234567890',
      packages: 'Aspirin',
      packageSize: 'Medium',
      packageWeight: 0.7,
      packageTypes: ['document'],
    });
    expect(router.replace).toHaveBeenCalledWith('/recurring-deliveries');
  });

  it('orders it on the chosen days, and starts with the day of today', async () => {
    await render(<RepeatDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'On some days' }));
    expect(screen.getByRole('checkbox', { name: DAYS[today] })).toBeChecked();
    const other = (today + 2) % 7;
    await fireEvent.press(screen.getByRole('checkbox', { name: DAYS[other] }));
    await save();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ freq: 'WEEKLY', daysOfWeek: [today, other].sort() }),
    );
  });

  it('needs a day', async () => {
    await render(<RepeatDeliveryScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'On some days' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: DAYS[today] }));
    await save();
    expect(screen.getByRole('alert', { name: 'Choose at least one day.' })).toBeOnTheScreen();
    expect(create).not.toHaveBeenCalled();
  });

  it('says why the server does not take it', async () => {
    create.mockRejectedValue(new ApiError(409, { message: 'You have 20 recurring deliveries.' }));
    await render(<RepeatDeliveryScreen />);
    await save();
    expect(screen.getByRole('alert', { name: 'You have 20 recurring deliveries.' })).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('sends the customer to look when there was no answer: a second one orders everything twice', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    create.mockRejectedValue(new ApiError(0, { message: 'Network error' }));
    await render(<RepeatDeliveryScreen />);
    await save();
    expect(alert).toHaveBeenCalledWith('We did not get an answer', expect.any(String), expect.any(Array));
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find(({ text }) => text === 'Look')?.onPress?.();
    expect(router.replace).toHaveBeenCalledWith('/recurring-deliveries');
    alert.mockRestore();
  });

  it('asks which delivery when it does not come from one', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({});
    await render(<RepeatDeliveryScreen />);
    expect(screen.queryByRole('button', { name: 'Start repeating' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'See my deliveries' }));
    expect(router.replace).toHaveBeenCalledWith('/orders?tab=completed');
  });
});
