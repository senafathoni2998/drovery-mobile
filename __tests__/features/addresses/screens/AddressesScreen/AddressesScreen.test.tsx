import React from 'react';
import { AccessibilityInfo, Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AddressesScreen } from '@/features/addresses/screens/AddressesScreen/AddressesScreen';
import { useAddresses } from '@/features/addresses/hooks/useAddresses';

jest.mock('@/features/addresses/hooks/useAddresses', () => ({ useAddresses: jest.fn() }));


// Icons render as a text carrying their family and name, so a test can tell the outline pin from the filled one.
jest.mock('@expo/vector-icons', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { Text } = require('react-native');
  const React = require('react');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const icon = (family: string) => {
    const Icon = ({ name }: { name: string }) => React.createElement(Text, { testID: `${family}:${name}` });
    Icon.displayName = family;
    return Icon;
  };
  return { Ionicons: icon('Ionicons'), MaterialIcons: icon('MaterialIcons') };
});

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const home = {
  id: 'a1',
  userId: 'u1',
  label: 'Home',
  address: 'Jl. Contoh Raya No. 21',
  lat: null,
  lng: null,
  isDefault: true,
  createdAt: '',
  updatedAt: '',
};
const office = { ...home, id: 'a2', label: 'Office', address: 'Jl. Percobaan No. 5', isDefault: false };

const actions = {
  refetch: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  setDefault: jest.fn(),
  remove: jest.fn(),
};

function mockAddresses(state: Partial<{ data: unknown[]; loading: boolean; error: string | null }> = {}) {
  (useAddresses as jest.Mock).mockReturnValue({
    data: [home, office],
    loading: false,
    error: null,
    ...actions,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  actions.create.mockResolvedValue(undefined);
  actions.update.mockResolvedValue(undefined);
  actions.setDefault.mockResolvedValue(undefined);
  actions.remove.mockResolvedValue(undefined);
  mockAddresses();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('AddressesScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, each address with its actions and the Default chip', async () => {
    await render(<AddressesScreen />);
    expect(screen.getByRole('header', { name: 'Saved addresses' })).toBeOnTheScreen();
    expect(screen.getByText('Home')).toBeOnTheScreen();
    expect(screen.getByText('Jl. Percobaan No. 5')).toBeOnTheScreen();
    expect(screen.getByText('Default')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(2);
    // Only the address that is not the default offers "Set as default".
    expect(screen.getAllByRole('button', { name: 'Set as default' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Add address' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('draws each address with an outline map pin', async () => {
    await render(<AddressesScreen />);
    expect(screen.getAllByTestId('Ionicons:location-outline', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.queryByTestId('MaterialIcons:location-on', { includeHiddenElements: true })).toBeNull();
  });

  it('opens the add sheet with its title, fields and buttons', async () => {
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));
    expect(screen.getByText('Add new address')).toBeOnTheScreen();
    expect(screen.getByLabelText('Label')).toHaveProp('placeholder', 'For example Home or Office');
    expect(screen.getByLabelText('Address')).toHaveProp('placeholder', 'Street, city, postal code');
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeOnTheScreen();
  });

  it('shows the validation message inside the sheet instead of an alert, and announces it', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => undefined);
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));
    const sheetButtons = screen.getAllByRole('button', { name: 'Add address' });
    await fireEvent.press(sheetButtons[sheetButtons.length - 1]);
    expect(screen.getByRole('alert', { name: 'Enter both a label and an address.' })).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Enter both a label and an address.', { queue: true });
    expect(actions.create).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
    announce.mockRestore();
  });

  // Behaviour that must survive
  it('creates an address from the trimmed label and address', async () => {
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Add address' }));
    await fireEvent.changeText(screen.getByLabelText('Label'), '  Studio ');
    await fireEvent.changeText(screen.getByLabelText('Address'), ' Jl. Baru No. 3 ');
    const sheetButtons = screen.getAllByRole('button', { name: 'Add address' });
    await fireEvent.press(sheetButtons[sheetButtons.length - 1]);
    await waitFor(() =>
      expect(actions.create).toHaveBeenCalledWith({ label: 'Studio', address: 'Jl. Baru No. 3' }),
    );
    await waitFor(() => expect(screen.queryByText('Add new address')).not.toBeOnTheScreen());
  });

  it('edits an address with its current values filled in', async () => {
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Edit' })[1]);
    expect(screen.getByText('Edit address')).toBeOnTheScreen();
    expect(screen.getByLabelText('Label')).toHaveProp('value', 'Office');
    await fireEvent.changeText(screen.getByLabelText('Address'), 'Jl. Pindah No. 9');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(actions.update).toHaveBeenCalledWith('a2', { label: 'Office', address: 'Jl. Pindah No. 9' }),
    );
  });

  it('sets an address as default', async () => {
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Set as default' }));
    expect(actions.setDefault).toHaveBeenCalledWith('a2');
  });

  it('asks before removing and removes only after the owner confirms', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<AddressesScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(alert).toHaveBeenCalledWith(
      'Remove Address',
      'Are you sure you want to remove this address?',
      expect.any(Array),
    );
    expect(actions.remove).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await buttons.find((b) => b.text === 'Remove')!.onPress!();
    expect(actions.remove).toHaveBeenCalledWith('a1');
    alert.mockRestore();
  });

  // States the artboard omits
  it('shows the empty state with its message and still offers Add address', async () => {
    mockAddresses({ data: [] });
    await render(<AddressesScreen />);
    expect(screen.getByText('No saved addresses')).toBeOnTheScreen();
    expect(screen.getByText('Save your frequent addresses for faster deliveries.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add address' })).toBeOnTheScreen();
  });

  it('shows the load error with a Try again button', async () => {
    mockAddresses({ data: [], error: 'Network down' });
    await render(<AddressesScreen />);
    expect(screen.getByText("Couldn't load your addresses")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add address' })).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(actions.refetch).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner while loading and no Add address button', async () => {
    mockAddresses({ data: [], loading: true });
    await render(<AddressesScreen />);
    expect(screen.queryByText('No saved addresses')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add address' })).not.toBeOnTheScreen();
  });

  it('keeps the last address clear of the navigation bar while there is no bottom bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    mockAddresses({ data: [], error: 'Network down' });
    await render(<AddressesScreen />);
    const scroll = screen.getByTestId('addresses-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
