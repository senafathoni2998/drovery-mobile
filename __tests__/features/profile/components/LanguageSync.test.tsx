import React from 'react';
import { act, render } from '@testing-library/react-native';
import { useAuth } from '@/contexts/AuthContext';
import { LanguageSync } from '@/features/profile/components/LanguageSync';
import { profileApi } from '@/features/profile/services/profileApi';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'id' }) }));
jest.mock('@/features/profile/services/profileApi', () => ({ profileApi: { updateMe: jest.fn() } }));

const updateMe = profileApi.updateMe as jest.Mock;
const signedInAs = async (user: unknown) => {
  (useAuth as jest.Mock).mockReturnValue({ user });
  await render(<LanguageSync />);
  await act(async () => undefined);
};
beforeEach(() => updateMe.mockReset().mockResolvedValue({}));

describe('LanguageSync', () => {
  it('tells the server when it writes in another language', async () => {
    await signedInAs({ id: 'u-1', locale: 'en' });
    expect(updateMe.mock.calls).toEqual([[{ locale: 'id' }]]);
  });

  it.each([
    ['knows it already', { id: 'u-1', locale: 'id' }],
    ['does not say which one it uses', { id: 'u-1' }],
    ['has nobody signed in', null],
  ])('asks nothing of a server that %s', async (_why, user) => {
    await signedInAs(user);
    expect(updateMe).not.toHaveBeenCalled();
  });

  it('does not mind when it does not get through', async () => {
    updateMe.mockRejectedValue(new Error('no signal'));
    await expect(signedInAs({ id: 'u-1', locale: 'en' })).resolves.toBeUndefined();
  });
});
