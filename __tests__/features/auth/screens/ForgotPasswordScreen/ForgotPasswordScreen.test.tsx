import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ForgotPasswordScreen } from '@/features/auth/screens/ForgotPasswordScreen/ForgotPasswordScreen';
import { passwordApi } from '@/features/auth/services/passwordApi';

jest.mock('@/features/auth/services/passwordApi', () => ({
  passwordApi: { forgotPassword: jest.fn(), resetPassword: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const forgotPassword = passwordApi.forgotPassword as jest.Mock;

async function submit(email: string) {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  forgotPassword.mockResolvedValue(undefined);
});

describe('ForgotPasswordScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the sub-line and the email field', async () => {
    await render(<ForgotPasswordScreen />);
    expect(screen.getByRole('header', { name: 'Forgot password?' })).toBeOnTheScreen();
    expect(screen.getByText("Enter your email and we'll send you a reset link.")).toBeOnTheScreen();
    expect(screen.getByLabelText('Email')).toHaveProp('placeholder', 'you@example.com');
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeOnTheScreen();
  });

  it('has a named back button that returns to log in', async () => {
    await render(<ForgotPasswordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to login' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('shows the sent state with its heading and both actions', async () => {
    await render(<ForgotPasswordScreen />);
    await submit('mika@example.com');
    expect(await screen.findByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
    expect(
      screen.getByText(/If an account exists for mika@example\.com, we've sent a reset link\./),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Enter reset code' }));
    expect(router.replace).toHaveBeenCalledWith('/reset-password');
    // The hero's round back button and the text button share a name once the form is gone.
    const backs = screen.getAllByRole('button', { name: 'Back to login' });
    await fireEvent.press(backs[backs.length - 1]);
    expect(router.replace).toHaveBeenLastCalledWith('/login');
  });

  // Behaviour that must survive
  it('sends the typed email', async () => {
    await render(<ForgotPasswordScreen />);
    await submit('mika@example.com');
    await waitFor(() => expect(forgotPassword).toHaveBeenCalledWith('mika@example.com'));
  });

  it('validates the email before sending', async () => {
    await render(<ForgotPasswordScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(screen.getByText('Email is required')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Email'), 'nope');
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(screen.getByText('Enter a valid email')).toBeOnTheScreen();
    expect(forgotPassword).not.toHaveBeenCalled();
  });

  // States the artboard omits
  // The server answers the same whether there is an account or not, so this gives nothing away.
  it('does not promise an email that was not sent', async () => {
    forgotPassword.mockRejectedValue(new Error('No internet connection'));
    await render(<ForgotPasswordScreen />);
    await submit('mika@example.com');
    expect(screen.getByText('No internet connection')).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Check your email' })).toBeNull();
    forgotPassword.mockResolvedValue(undefined);
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(screen.getByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
  });

  it('blocks a second press and locks the field while sending', async () => {
    let finish: () => void = () => undefined;
    forgotPassword.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'mika@example.com');
    const press = fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveProp('editable', false));
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeDisabled();
    expect(forgotPassword).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    await press;
    expect(await screen.findByRole('header', { name: 'Check your email' })).toBeOnTheScreen();
  });

  it('keeps its last element clear of the bottom safe area', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<ForgotPasswordScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('auth-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBe(44);
  });
});
