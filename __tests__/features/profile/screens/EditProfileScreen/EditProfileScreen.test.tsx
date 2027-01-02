import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { EditProfileScreen } from '@/features/profile/screens/EditProfileScreen/EditProfileScreen';
import { profileApi } from '@/features/profile/services/profileApi';

const mockRefreshUser = jest.fn();

const mockUser = {
  name: 'Mika Ratna',
  email: 'mika.ratna@example.com',
  phone: '+62 812 5550 142' as string | null,
  address: 'Jl. Contoh Raya No. 21' as string | null,
  bio: '' as string | null,
};
let mockCurrentUser = mockUser;
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockCurrentUser, refreshUser: mockRefreshUser }),
}));

jest.mock('@/features/profile/services/profileApi', () => ({
  profileApi: { updateMe: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const updateMe = profileApi.updateMe as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockCurrentUser = mockUser;
  (useRouter as jest.Mock).mockReturnValue(router);
  updateMe.mockResolvedValue(undefined);
  mockRefreshUser.mockResolvedValue(undefined);
});

describe('EditProfileScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the section headings and the sentence-case labels', async () => {
    await render(<EditProfileScreen />);
    expect(screen.getByRole('header', { name: 'Edit profile' })).toBeOnTheScreen();
    expect(screen.getByText('Personal information')).toBeOnTheScreen();
    expect(screen.getByText('Default address')).toBeOnTheScreen();
    expect(screen.getByText('About')).toBeOnTheScreen();
    expect(screen.getByLabelText('Full name')).toHaveProp('value', 'Mika Ratna');
    expect(screen.getByLabelText('Phone number (optional)')).toHaveProp('value', '+62 812 5550 142');
    expect(screen.getByLabelText('Bio')).toBeOnTheScreen();
  });

  it('names the back button and has a Save changes button', async () => {
    await render(<EditProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeOnTheScreen();
  });

  // There was a camera on the picture, and nothing behind it.
  it('does not promise that the picture can be changed', async () => {
    await render(<EditProfileScreen />);
    expect(screen.queryByTestId('avatar-edit-badge', { includeHiddenElements: true })).toBeNull();
  });

  it('shows the email, and that it stays as it is', async () => {
    await render(<EditProfileScreen />);
    expect(screen.getByLabelText('Email')).toHaveProp('value', 'mika.ratna@example.com');
    expect(screen.getByLabelText('Email')).toHaveProp('editable', false);
    expect(screen.getByText("You log in with this, so it can't be changed here.")).toBeOnTheScreen();
  });

  it('changes a name without a phone number and an address', async () => {
    mockCurrentUser = { ...mockUser, phone: null, address: null, bio: null };
    await render(<EditProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Full name'), ' Mika R. ');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(updateMe).toHaveBeenCalledWith({ name: 'Mika R.', phone: '', address: '', bio: '' });
  });

  // Behaviour that must survive
  it('saves the edited values, refreshes the user and goes back', async () => {
    await render(<EditProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Mika R.');
    await fireEvent.changeText(screen.getByLabelText('Bio'), 'Drone fan');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(updateMe).toHaveBeenCalledWith({
      name: 'Mika R.',
      phone: '+62 812 5550 142',
      address: 'Jl. Contoh Raya No. 21',
      bio: 'Drone fan',
    });
    expect(mockRefreshUser).toHaveBeenCalledTimes(1);
  });

  it('shows the validation message and does not save an empty name', async () => {
    await render(<EditProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Full name'), '  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Full name is required')).toBeOnTheScreen();
    expect(updateMe).not.toHaveBeenCalled();
  });

  // States the artboard omits
  it('alerts the error message when saving fails and stays on the page', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    updateMe.mockRejectedValue(new Error('Server said no'));
    await render(<EditProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn't save your profile", 'Server said no'));
    expect(router.back).not.toHaveBeenCalled();
    alert.mockRestore();
  });
});
