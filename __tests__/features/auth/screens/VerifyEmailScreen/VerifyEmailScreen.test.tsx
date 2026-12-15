import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VerifyEmailScreen } from '@/features/auth/screens/VerifyEmailScreen/VerifyEmailScreen';
import { useAuth } from '@/contexts/AuthContext';
import { verificationApi } from '@/features/auth/services/verificationApi';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/features/auth/services/verificationApi', () => ({
  verificationApi: { verifyEmail: jest.fn(), resendVerification: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const refreshUser = jest.fn();
const verifyEmail = verificationApi.verifyEmail as jest.Mock;
const resendVerification = verificationApi.resendVerification as jest.Mock;

function signedIn(isAuthenticated: boolean) {
  (useAuth as jest.Mock).mockReturnValue({ refreshUser, isAuthenticated });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  signedIn(false);
  verifyEmail.mockResolvedValue(undefined);
  resendVerification.mockResolvedValue(undefined);
  refreshUser.mockResolvedValue(undefined);
});

describe('VerifyEmailScreen', () => {
  // What the restyle introduces
  it('opens with the heading, the sub-line and the code field', async () => {
    await render(<VerifyEmailScreen />);
    expect(screen.getByRole('header', { name: 'Verify your email' })).toBeOnTheScreen();
    expect(screen.getByText('Enter the code from your email, or tap the link we sent.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Verification code')).toHaveProp('placeholder', 'Paste the code from your email');
    expect(screen.getByRole('button', { name: 'Verify email' })).toBeOnTheScreen();
  });

  it('has a named back button that leaves for log in when signed out', async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to login' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  it('shows the verified state with a Continue button', async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), ' abc123 ');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    expect(await screen.findByRole('header', { name: 'Email verified' })).toBeOnTheScreen();
    expect(screen.getByText('Thanks! Your email is now confirmed.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });

  // Behaviour that must survive
  it('verifies the trimmed code and refreshes the user', async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), ' abc123 ');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    await waitFor(() => expect(refreshUser).toHaveBeenCalledTimes(1));
    expect(verifyEmail).toHaveBeenCalledWith('abc123');
  });

  it('asks for a code when the field is empty', async () => {
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    expect(screen.getByText('Verification code is required')).toBeOnTheScreen();
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it('verifies on its own when it opens from the email link', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ token: 'from-link' });
    await render(<VerifyEmailScreen />);
    await waitFor(() => expect(verifyEmail).toHaveBeenCalledWith('from-link'));
    expect(await screen.findByRole('header', { name: 'Email verified' })).toBeOnTheScreen();
  });

  it('offers a resend only to a signed-in user, and confirms it', async () => {
    await render(<VerifyEmailScreen />);
    expect(screen.queryByRole('button', { name: 'Resend verification email' })).not.toBeOnTheScreen();
    await screen.unmount();

    signedIn(true);
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Resend verification email' }));
    expect(resendVerification).toHaveBeenCalledTimes(1);
    const note = await screen.findByText("We've sent a new verification email.");
    expect(note).toBeOnTheScreen();
    // A confirmation, not an error: it is not announced as one.
    expect(note).not.toHaveProp('accessibilityLiveRegion');
  });

  it('still shows a failed resend as an error', async () => {
    signedIn(true);
    resendVerification.mockRejectedValue(new Error('offline'));
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Resend verification email' }));
    const message = await screen.findByText("Couldn't resend right now. Try again later.");
    expect(message).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.queryByText("We've sent a new verification email.")).not.toBeOnTheScreen();
  });

  it('goes back to the tabs when signed in', async () => {
    signedIn(true);
    await render(<VerifyEmailScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to home' }));
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });

  // States the artboard omits
  it('shows the server message when the code is rejected', async () => {
    verifyEmail.mockRejectedValue(new Error('Code expired'));
    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), 'bad');
    await fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    expect(await screen.findByText('Code expired')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Verify email' })).toBeOnTheScreen();
  });

  it('shows Verifying while it waits', async () => {
    let finish: () => void = () => undefined;
    verifyEmail.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await render(<VerifyEmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('Verification code'), 'abc');
    const press = fireEvent.press(screen.getByRole('button', { name: 'Verify email' }));
    expect(await screen.findByText('Verifying…')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Verify email' })).not.toBeOnTheScreen();
    await act(async () => finish());
    await press;
    expect(await screen.findByRole('header', { name: 'Email verified' })).toBeOnTheScreen();
  });

  it('keeps its last element clear of the bottom safe area', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<VerifyEmailScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('auth-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBe(44);
  });
});
