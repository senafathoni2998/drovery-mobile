import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { EmailVerificationBanner } from '@/features/auth/components/EmailVerificationBanner';
import { useAuth } from '@/contexts/AuthContext';
import { verificationApi } from '@/features/auth/services/verificationApi';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/features/auth/services/verificationApi', () => ({
  verificationApi: { verifyEmail: jest.fn(), resendVerification: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const resendVerification = verificationApi.resendVerification as jest.Mock;

function auth(value: object) {
  (useAuth as jest.Mock).mockReturnValue(value);
}
const unverified = { isAuthenticated: true, user: { email: 'mika@example.com', emailVerified: false } };

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  resendVerification.mockResolvedValue(undefined);
});

describe('EmailVerificationBanner', () => {
  // What the restyle introduces
  it('shows the prompt with its two actions as buttons', async () => {
    auth(unverified);
    await render(<EmailVerificationBanner />);
    expect(screen.getByText('Verify your email')).toBeOnTheScreen();
    expect(screen.getByText('Confirm mika@example.com to secure your account.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Verify now' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resend email' })).toBeOnTheScreen();
  });

  // Behaviour that must survive
  it('opens the verify screen', async () => {
    auth(unverified);
    await render(<EmailVerificationBanner />);
    await fireEvent.press(screen.getByRole('button', { name: 'Verify now' }));
    expect(router.push).toHaveBeenCalledWith('/verify-email');
  });

  it('resends once, then confirms and drops the resend action', async () => {
    auth(unverified);
    await render(<EmailVerificationBanner />);
    await fireEvent.press(screen.getByRole('button', { name: 'Resend email' }));
    expect(resendVerification).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Verification email sent — check your inbox.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Resend email' })).not.toBeOnTheScreen();
  });

  it.each([
    ['signed out', { isAuthenticated: false, user: null }],
    ['already verified', { isAuthenticated: true, user: { email: 'mika@example.com', emailVerified: true } }],
    ['without a user', { isAuthenticated: true, user: null }],
  ])('renders nothing when %s', async (_name, value) => {
    auth(value);
    await render(<EmailVerificationBanner />);
    expect(screen.queryByText('Verify your email')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  // States the artboard omits
  it('blocks a second resend while sending and offers it again if sending fails', async () => {
    auth(unverified);
    let fail: (e: Error) => void = () => undefined;
    resendVerification.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    await render(<EmailVerificationBanner />);
    const first = fireEvent.press(screen.getByRole('button', { name: 'Resend email' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Resend email' })).toBeDisabled());
    expect(screen.getByText('Sending…')).toBeOnTheScreen();
    await act(async () => fail(new Error('offline')));
    await first;
    await waitFor(() => expect(screen.getByRole('button', { name: 'Resend email' })).toBeEnabled());
  });
});
