import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DeleteAccountScreen } from '@/features/profile/screens/DeleteAccountScreen';
import { api, ApiError } from '@/services/api/apiClient';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/services/api/apiClient', () => ({
  ...jest.requireActual('@/services/api/apiClient'),
  api: { get: jest.fn(), post: jest.fn() },
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));

const router = { back: jest.fn(), push: jest.fn() };
const logout = jest.fn();
const [get, post] = [api.get as jest.Mock, api.post as jest.Mock];
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const PASSWORD = 'x'.repeat(8);

const open = async () => {
  await render(<DeleteAccountScreen />);
  await act(async () => undefined);
};
const press = () => fireEvent.press(screen.getByRole('button', { name: 'Delete my account' }));
/** Presses a button of the question that is open. */
const answer = async (label: string) => {
  const buttons = alert.mock.calls.at(-1)?.[2] ?? [];
  await act(async () => buttons.find(({ text }) => text === label)?.onPress?.());
};

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useAuth as jest.Mock).mockReturnValue({ logout });
  get.mockResolvedValue({ balance: 0, currency: 'usd', transactions: [] });
  post.mockResolvedValue({ success: true });
});

describe('DeleteAccountScreen', () => {
  it('says what goes, and what stays', async () => {
    await open();
    expect(screen.getByText(/your name, email and phone number/i)).toBeOnTheScreen();
    expect(screen.getByText(/orders stay for 3 years, without your name/i)).toBeOnTheScreen();
    expect(screen.queryByText(/of credits/i)).toBeNull();
  });

  it('says how much credit is lost', async () => {
    get.mockResolvedValue({ balance: 12.5, currency: 'usd', transactions: [] });
    await open();
    expect(screen.getByText(/you still have \$12\.50 of credits/i)).toBeOnTheScreen();
  });

  it('asks once more, deletes it, and signs out', async () => {
    await open();
    await fireEvent.changeText(screen.getByLabelText('Your password'), PASSWORD);
    await press();
    expect(post).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(
      'Delete your account?',
      'This cannot be undone.',
      expect.anything(),
    );

    await answer('Delete');
    expect(post).toHaveBeenCalledWith('/users/me/delete', { password: PASSWORD });
    expect(logout).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenLastCalledWith('Your account is deleted');
  });

  it('does nothing when the answer is no', async () => {
    await open();
    await fireEvent.changeText(screen.getByLabelText('Your password'), PASSWORD);
    await press();
    await answer('Cancel');
    expect(post).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
  });

  it('needs the password before it asks', async () => {
    await open();
    await press();
    expect(screen.getByText('Enter your password')).toBeOnTheScreen();
    expect(alert).not.toHaveBeenCalled();
  });

  it.each([
    ['WRONG_PASSWORD', 400, 'That is not your password.'],
    ['ACCOUNT_BUSY', 409, 'You still have a delivery that is not finished.'],
  ])('stays signed in on %s, and says why', async (code, status, message) => {
    post.mockRejectedValue(new ApiError(status, { code, message }));
    await open();
    await fireEvent.changeText(screen.getByLabelText('Your password'), PASSWORD);
    await press();
    await answer('Delete');

    expect(screen.getByText(message)).toBeOnTheScreen();
    expect(logout).not.toHaveBeenCalled();
    // What is in the way can be seen from here.
    const toOrders = screen.queryByRole('button', { name: 'Show my orders' });
    if (code !== 'ACCOUNT_BUSY') return expect(toOrders).toBeNull();
    await fireEvent.press(toOrders!);
    expect(router.push).toHaveBeenCalledWith('/orders');
  });
});
