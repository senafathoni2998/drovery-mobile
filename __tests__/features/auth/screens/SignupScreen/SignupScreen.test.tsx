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

  // Google and Apple were drawn, and did nothing.
  it('offers nothing that does not work', async () => {
    await render(<SignupScreen />);
    for (const name of ['or', 'Google', 'Apple']) {
      expect(screen.queryByText(name, { includeHiddenElements: true })).toBeNull();
    }
  });

  it('opens the terms that it asks to agree with', async () => {
    await render(<SignupScreen />);
    await fireEvent.press(screen.getByRole('link', { name: 'Terms and Privacy Policy' }));
    expect(router.push).toHaveBeenCalledWith('/terms-privacy');
  });

  describe('the code of the friend who invited them', () => {
    const create = () => fireEvent.press(screen.getByRole('button', { name: 'Create account' }));

    it('goes along, in the spelling of the server', async () => {
      await render(<SignupScreen />);
      await fillIn('Mika Sato', 'mika@example.com', 'secret1', 'secret1');
      await fireEvent.changeText(screen.getByLabelText('Referral code (optional)'), ' ab12cd34 ');
      await create();
      expect(signup).toHaveBeenCalledWith('Mika Sato', 'mika@example.com', 'secret1', 'AB12CD34');
    });

    it('says so at the field when nobody has it', async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
      const error = 'Nobody has this referral code.';
      signup.mockResolvedValue({ success: false, code: 'REFERRAL_UNKNOWN', error });
      await render(<SignupScreen />);
      await fillIn('Mika Sato', 'mika@example.com', 'secret1', 'secret1');
      await fireEvent.changeText(screen.getByLabelText('Referral code (optional)'), 'WRONG');
      await create();
      expect(screen.getByText(error)).toBeOnTheScreen();
      expect(alert).not.toHaveBeenCalled();
      await fireEvent.changeText(screen.getByLabelText('Referral code (optional)'), '');
      expect(screen.queryByText(error)).toBeNull();
      await create();
      expect(signup).toHaveBeenLastCalledWith('Mika Sato', 'mika@example.com', 'secret1', undefined);
      alert.mockRestore();
    });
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
  it('signs up with the typed details, and leaves the way to Home to the auth gate', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<SignupScreen />);
    await fillIn(' Mika Sato ', 'mika@example.com ', 'secret1', 'secret1');
    await fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    expect(signup).toHaveBeenCalledWith('Mika Sato', 'mika@example.com', 'secret1', undefined);
    expect(alert).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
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
    expect(alert).toHaveBeenCalledWith("Couldn't create your account", 'Email already in use');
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
