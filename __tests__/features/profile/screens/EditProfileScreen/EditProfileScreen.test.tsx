import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { EditProfileScreen } from '@/features/profile/screens/EditProfileScreen/EditProfileScreen';
import { profileApi } from '@/features/profile/services/profileApi';

const mockRefreshUser = jest.fn();

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      name: 'Mika Ratna',
      email: 'mika.ratna@example.com',
      phone: '+62 812 5550 142',
      address: 'Jl. Contoh Raya No. 21',
      bio: '',
    },
    refreshUser: mockRefreshUser,
  }),
}));

jest.mock('@/features/profile/services/profileApi', () => ({
  profileApi: { updateMe: jest.fn() },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };
const updateMe = profileApi.updateMe as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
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
    expect(screen.getByLabelText('Phone number')).toHaveProp('value', '+62 812 5550 142');
    expect(screen.getByLabelText('Bio')).toBeOnTheScreen();
  });

  it('names the back button and has a Save changes button', async () => {
    await render(<EditProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeOnTheScreen();
  });

  it('draws the camera badge as decoration: no button, hidden from screen readers', async () => {
    await render(<EditProfileScreen />);
    expect(screen.queryByRole('button', { name: 'Change profile photo' })).toBeNull();
    const badge = screen.getByTestId('avatar-edit-badge', { includeHiddenElements: true });
    expect(badge).toHaveProp('accessibilityElementsHidden', true);
    expect(badge).toHaveProp('importantForAccessibility', 'no-hide-descendants');
    expect(badge).not.toHaveProp('accessibilityRole');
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
    await fireEvent.changeText(screen.getByLabelText('Full name'), '');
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
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Error', 'Server said no'));
    expect(router.back).not.toHaveBeenCalled();
    alert.mockRestore();
  });
});
