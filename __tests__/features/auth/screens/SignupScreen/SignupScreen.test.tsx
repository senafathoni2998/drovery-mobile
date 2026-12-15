import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { SignupScreen } from '@/features/auth/screens/SignupScreen/SignupScreen';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const signup = jest.fn();

async function fillIn(name: string, email: string, password: string, confirm: string) {
  await fireEvent.changeText(screen.getByLabelText('Full name'), name);
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.changeText(screen.getByLabelText('Confirm password'), confirm);
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useAuth as jest.Mock).mockReturnValue({ signup });
  signup.mockResolvedValue({ success: true });
});

describe('SignupScreen', () => {
  // What the restyle introduces
  it('opens with the heading and the sub-line', async () => {
    await render(<SignupScreen />);
    expect(screen.getByRole('header', { name: 'Create account' })).toBeOnTheScreen();
    expect(screen.getByText('Sign up to get started')).toBeOnTheScreen();
  });

  it('labels its four fields as the design does', async () => {
    await render(<SignupScreen />);
    for (const label of ['Full name', 'Email', 'Password', 'Confirm password']) {
      expect(screen.getByLabelText(label)).toBeOnTheScreen();
    }
    expect(screen.getByText('Min. 6 characters')).toBeOnTheScreen();
  });

  it('labels its buttons as the design does', async () => {
    await render(<SignupScreen />);
    expect(screen.getByRole('button', { name: 'Create account' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeOnTheScreen();
  });

  it('draws Google and Apple as plain decoration, hidden from screen readers, because they do nothing', async () => {
    await render(<SignupScreen />);
    expect(screen.queryByRole('button', { name: 'Google' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Apple' })).toBeNull();
    expect(screen.queryByText('or')).toBeNull();
    expect(screen.queryByText('Google')).toBeNull();
    expect(screen.queryByText('Apple')).toBeNull();
    // Still drawn, as before.
    expect(screen.getByText('or', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Google', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Apple', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('shows and hides each password on its own eye', async () => {
    await render(<SignupScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByLabelText('Confirm password')).toHaveProp('secureTextEntry', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show confirm password' }));
    expect(screen.getByLabelText('Confirm password')).toHaveProp('secureTextEntry', false);
  });

  // Behaviour that must survive
  it('signs up with the typed details and offers to go on to the tabs', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<SignupScreen />);
    await fillIn('Mika Sato', 'mika@example.com', 'secret1', 'secret1');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(signup).toHaveBeenCalledWith('Mika Sato', 'mika@example.com', 'secret1');
    expect(alert).toHaveBeenCalledWith('Success', 'Account created successfully!', [
      { text: 'OK', onPress: expect.any(Function) },
    ]);
    alert.mock.calls[0][2]?.[0].onPress?.();
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
    alert.mockRestore();
  });

  it('shows the validation messages and does not sign up', async () => {
    await render(<SignupScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Name is required')).toBeOnTheScreen();
    expect(screen.getByText('Email is required')).toBeOnTheScreen();
    expect(screen.getByText('Password is required')).toBeOnTheScreen();
    expect(screen.getByText('Please confirm your password')).toBeOnTheScreen();
    await fillIn('Mika', 'mika@example.com', 'secret1', 'other');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Passwords do not match')).toBeOnTheScreen();
    expect(signup).not.toHaveBeenCalled();
  });

  it('goes back to log in', async () => {
    await render(<SignupScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(router.replace).toHaveBeenCalledWith('/login');
  });

  // States the artboard omits
  it('tells the user when sign up fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    signup.mockResolvedValue({ success: false, error: 'Email already in use' });
    await render(<SignupScreen />);
    await fillIn('Mika Sato', 'mika@example.com', 'secret1', 'secret1');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(alert).toHaveBeenCalledWith('Signup Failed', 'Email already in use');
    alert.mockRestore();
  });

  it('blocks a second press and locks the fields while signing up', async () => {
    let finish: (v: { success: boolean; error?: string }) => void = () => undefined;
    signup.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<SignupScreen />);
    await fillIn('Mika Sato', 'mika@example.com', 'secret1', 'secret1');
    const firstPress = fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveProp('editable', false));
    expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled();
    expect(signup).toHaveBeenCalledTimes(1);
    await act(async () => finish({ success: false, error: 'x' }));
    await firstPress;
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveProp('editable', true));
    alert.mockRestore();
  });

  it('keeps the terms notice', async () => {
    await render(<SignupScreen />);
    expect(screen.getByText(/By continuing, you agree to our/)).toBeOnTheScreen();
  });

  it('keeps its last element clear of the bottom safe area', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<SignupScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('auth-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBe(44);
  });
});
