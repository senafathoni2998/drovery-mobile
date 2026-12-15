import React from 'react';
import { AccessibilityInfo, Alert, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ResetPasswordScreen } from '@/features/auth/screens/ResetPasswordScreen/ResetPasswordScreen';
import { passwordApi } from '@/features/auth/services/passwordApi';

jest.mock('@/features/auth/services/passwordApi', () => ({
  passwordApi: { forgotPassword: jest.fn(), resetPassword: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const resetPassword = passwordApi.resetPassword as jest.Mock;

async function fillIn(code: string, password: string, confirm: string) {
  await fireEvent.changeText(screen.getByLabelText('Reset code'), code);
  await fireEvent.changeText(screen.getByLabelText('New password'), password);
  await fireEvent.changeText(screen.getByLabelText('Confirm new password'), confirm);
}

const press = () => fireEvent.press(screen.getByRole('button', { name: 'Reset password' }));

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  resetPassword.mockResolvedValue(undefined);
});

describe('ResetPasswordScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the sub-line and the three fields', async () => {
    await render(<ResetPasswordScreen />);
    expect(screen.getByRole('header', { name: 'Set a new password' })).toBeOnTheScreen();
    expect(screen.getByText('Enter the reset code from your email and choose a new password.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Reset code')).toHaveProp('placeholder', 'Paste the code from your email');
    expect(screen.getByLabelText('New password')).toBeOnTheScreen();
    expect(screen.getByLabelText('Confirm new password')).toBeOnTheScreen();
    expect(screen.getByText('At least 6 characters')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Reset password' })).toBeOnTheScreen();
  });

  it('has a named back button that returns to log in', async () => {
    await render(<ResetPasswordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to login' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('shows and hides both passwords with the new password eye', async () => {
    await render(<ResetPasswordScreen />);
    expect(screen.getByLabelText('New password')).toHaveProp('secureTextEntry', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show new password' }));
    expect(screen.getByLabelText('New password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByLabelText('Confirm new password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByRole('button', { name: 'Hide new password' })).toBeOnTheScreen();
  });

  it('announces the done state to screen readers', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => undefined);
    resetPassword.mockResolvedValue(undefined);
    await render(<ResetPasswordScreen />);
    expect(announce).not.toHaveBeenCalled();
    await fillIn('code-1', 'secret1', 'secret1');
    await press();
    await screen.findByRole('header', { name: 'Password updated' });
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Password updated. You can now log in with your new password.', { queue: true });
    announce.mockRestore();
  });

  // Behaviour that must survive
  it('resets with the trimmed code and the new password, then shows the done state', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<ResetPasswordScreen />);
    await fillIn(' code-1 ', 'secret1', 'secret1');
    await press();
    expect(await screen.findByRole('header', { name: 'Password updated' })).toBeOnTheScreen();
    expect(resetPassword).toHaveBeenCalledWith('code-1', 'secret1');
    expect(screen.getByText('You can now log in with your new password.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Reset code')).not.toBeOnTheScreen();
    expect(alert).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Go to login' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
    alert.mockRestore();
  });

  it('starts with the code from the email link', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ token: 'from-link' });
    await render(<ResetPasswordScreen />);
    expect(screen.getByLabelText('Reset code')).toHaveProp('value', 'from-link');
  });

  it('shows each validation message and does not call the API', async () => {
    await render(<ResetPasswordScreen />);
    await press();
    expect(screen.getByText('Reset code is required')).toBeOnTheScreen();
    await fillIn('code', '123', '123');
    await press();
    expect(screen.getByText('Password must be at least 6 characters')).toBeOnTheScreen();
    await fillIn('code', 'secret1', 'other');
    await press();
    expect(screen.getByText("Passwords don't match")).toBeOnTheScreen();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  // States the artboard omits
  it('shows the server message when the code is rejected', async () => {
    resetPassword.mockRejectedValue(new Error('Code expired'));
    await render(<ResetPasswordScreen />);
    await fillIn('code', 'secret1', 'secret1');
    await press();
    expect(await screen.findByText('Code expired')).toBeOnTheScreen();
  });

  it('blocks a second press and locks the fields while resetting', async () => {
    let finish: () => void = () => undefined;
    resetPassword.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<ResetPasswordScreen />);
    await fillIn('code', 'secret1', 'secret1');
    const first = press();
    await waitFor(() => expect(screen.getByLabelText('Reset code')).toHaveProp('editable', false));
    expect(screen.getByRole('button', { name: 'Reset password' })).toBeDisabled();
    expect(resetPassword).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    await first;
    expect(await screen.findByRole('header', { name: 'Password updated' })).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('keeps its last element clear of the bottom safe area', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<ResetPasswordScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('auth-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBe(44);
  });
});
