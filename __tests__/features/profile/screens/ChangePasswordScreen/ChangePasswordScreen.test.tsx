import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChangePasswordScreen } from '@/features/profile/screens/ChangePasswordScreen';
import { api, ApiError } from '@/services/api/apiClient';
import { saveTokens } from '@/services/api/tokenStorage';
import { registerForPushNotifications } from '@/services/notifications/push';

jest.mock('@/services/api/apiClient', () => ({
  ...jest.requireActual('@/services/api/apiClient'),
  api: { post: jest.fn() },
}));
jest.mock('@/services/api/tokenStorage', () => ({ saveTokens: jest.fn() }));
jest.mock('@/services/notifications/push', () => ({ registerForPushNotifications: jest.fn() }));

const router = { back: jest.fn() };
const post = api.post as jest.Mock;
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

const OLD = 'x'.repeat(8);
const NEW = 'y'.repeat(8);
const fillIn = async (current: string, next: string) => {
  await fireEvent.changeText(screen.getByLabelText('Current password'), current);
  await fireEvent.changeText(screen.getByLabelText('New password'), next);
};
const press = () => fireEvent.press(screen.getByRole('button', { name: 'Change password' }));

beforeEach(() => {
  jest.clearAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
  (useRouter as jest.Mock).mockReturnValue(router);
  post.mockResolvedValue({ accessToken: 'a2', refreshToken: 'r2' });
});

describe('ChangePasswordScreen', () => {
  it('changes it, and keeps this phone signed in with the new session', async () => {
    await render(<ChangePasswordScreen />);
    await fillIn(OLD, NEW);
    await press();

    expect(post).toHaveBeenCalledWith('/auth/change-password', {
      currentPassword: OLD,
      newPassword: NEW,
    });
    expect(saveTokens).toHaveBeenCalledWith('a2', 'r2');
    // The server forgot all phones of this account with the old sessions.
    expect(registerForPushNotifications).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith(
      'Your password is changed',
      expect.stringMatching(/other phones.*log in again/i),
    );
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('says at the field that the current one is wrong', async () => {
    post.mockRejectedValue(
      new ApiError(400, { code: 'WRONG_PASSWORD', message: 'That is not your password.' }),
    );
    await render(<ChangePasswordScreen />);
    await fillIn(OLD, NEW);
    await press();

    // The line under a field is read out by itself. A notice in the form is not.
    expect(await screen.findByText('That is not your password.')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(saveTokens).not.toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
    // It is gone as soon as that is corrected.
    await fireEvent.changeText(screen.getByLabelText('Current password'), NEW);
    expect(screen.queryByText('That is not your password.')).toBeNull();
  });

  it.each([
    ['', NEW, 'Enter the password that you log in with now'],
    [OLD, 'yyyyy', 'At least 6 characters'],
    [OLD, OLD, 'This is the password that you have already'],
  ])('asks the server nothing with %j and %j', async (current, next, says) => {
    await render(<ChangePasswordScreen />);
    await fillIn(current, next);
    await press();
    expect(screen.getByText(says)).toBeOnTheScreen();
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps what was typed when there is no connection', async () => {
    post.mockRejectedValue(new ApiError(0, { message: 'Network error.' }));
    await render(<ChangePasswordScreen />);
    await fillIn(OLD, NEW);
    await press();
    expect(await screen.findByText('Network error.')).not.toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByLabelText('New password')).toHaveProp('value', NEW);
  });
});
