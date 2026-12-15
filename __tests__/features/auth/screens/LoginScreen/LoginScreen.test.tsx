import React from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { LoginScreen } from '@/features/auth/screens/LoginScreen/LoginScreen';
import { useAuth } from '@/contexts/AuthContext';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const login = jest.fn();

async function fillIn(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
}

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  (useAuth as jest.Mock).mockReturnValue({ login });
  login.mockResolvedValue({ success: true });
});

describe('LoginScreen', () => {
  // What the restyle introduces
  it('opens with the heading and the sub-line', async () => {
    await render(<LoginScreen />);
    expect(screen.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
    expect(screen.getByText('Log in to continue')).toBeOnTheScreen();
  });

  it('labels its buttons as the design does', async () => {
    await render(<LoginScreen />);
    expect(screen.getByRole('button', { name: 'Log in' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Create an account' })).toBeOnTheScreen();
  });

  it('draws Google and Apple as plain decoration, hidden from screen readers, because they do nothing', async () => {
    await render(<LoginScreen />);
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

  it('names the password eye and flips it with the state the screen holds', async () => {
    await render(<LoginScreen />);
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', true);
    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveProp('secureTextEntry', false);
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeOnTheScreen();
  });

  it('has remember me as a checkbox that starts checked and toggles', async () => {
    await render(<LoginScreen />);
    const box = screen.getByRole('checkbox', { name: 'Remember me' });
    expect(box).toBeChecked();
    await fireEvent.press(box);
    expect(screen.getByRole('checkbox', { name: 'Remember me' })).not.toBeChecked();
  });

  // Behaviour that must survive
  it('logs in with the typed credentials and goes to the tabs', async () => {
    await render(<LoginScreen />);
    await fillIn('mika@example.com', 'secret1');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(login).toHaveBeenCalledWith('mika@example.com', 'secret1');
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });

  it('shows the validation messages and does not call login', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Email is required')).toBeOnTheScreen();
    expect(screen.getByText('Password is required')).toBeOnTheScreen();
    await fillIn('nope', '123');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter a valid email')).toBeOnTheScreen();
    expect(screen.getByText('Min. 6 characters')).toBeOnTheScreen();
    expect(login).not.toHaveBeenCalled();
  });

  it('goes to forgot password and to sign up', async () => {
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Forgot password?' }));
    expect(router.push).toHaveBeenCalledWith('/forgot-password');
    await fireEvent.press(screen.getByRole('button', { name: 'Create an account' }));
    expect(router.push).toHaveBeenCalledWith('/signup');
  });

  it('exits the app on the hardware back button while focused', async () => {
    const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
    let handler: (() => boolean) | undefined;
    const add = jest.spyOn(BackHandler, 'addEventListener').mockImplementation(((_: string, cb: () => boolean) => {
      handler = cb;
      return { remove: jest.fn() };
    }) as any);
    await render(<LoginScreen />);
    const effect = (useFocusEffect as jest.Mock).mock.calls[0][0] as () => () => void;
    effect();
    expect(add).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));
    expect(handler?.()).toBe(true);
    expect(exitApp).toHaveBeenCalledTimes(1);
    add.mockRestore();
    exitApp.mockRestore();
  });

  // States the artboard omits
  it('shows a failed login under the email field', async () => {
    login.mockResolvedValue({ success: false, error: 'Wrong email or password' });
    await render(<LoginScreen />);
    await fillIn('mika@example.com', 'secret1');
    await fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Wrong email or password')).toBeOnTheScreen();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('blocks a second press and locks the fields while logging in', async () => {
    let finish: (v: { success: boolean }) => void = () => undefined;
    login.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await render(<LoginScreen />);
    await fillIn('mika@example.com', 'secret1');
    // The press settles only once login does, so hold on to it instead of awaiting it here.
    const firstPress = fireEvent.press(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveProp('editable', false));
    expect(screen.getByRole('button', { name: 'Log in' })).toBeDisabled();
    expect(login).toHaveBeenCalledTimes(1);
    await act(async () => finish({ success: true }));
    await firstPress;
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveProp('editable', true));
  });

  it('keeps its last element clear of the bottom safe area', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<LoginScreen />);
    const content = StyleSheet.flatten(screen.getByTestId('auth-scroll').props.contentContainerStyle);
    expect(content.paddingBottom).toBe(44);
  });
});
