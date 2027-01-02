import React from 'react';
import { Alert, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { FavoritesScreen } from '@/features/favorites/screens/FavoritesScreen/FavoritesScreen';
import { useFavorites } from '@/features/favorites/hooks/useFavorites';

jest.mock('@/features/favorites/hooks/useFavorites', () => ({ useFavorites: jest.fn() }));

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
const refetch = jest.fn();
const remove = jest.fn();

const bento = {
  id: 'f1',
  userId: 'u1',
  label: 'Bento lunch (Food)',
  fromAddress: 'Jl. Contoh No. 10',
  toAddress: 'Jl. Percobaan No. 88',
  receiver: 'Raka Contoh',
  packages: 'Small, 0.5 kg',
  packageSize: 'Small',
  packageWeight: 0.5,
  packageTypes: ['food'],
};
const contract = { ...bento, id: 'f2', label: 'Signed contract (Document)', receiver: 'Sari Contoh' };

function mockFavorites(state: Partial<{ data: unknown[]; loading: boolean; error: string | null }> = {}) {
  (useFavorites as jest.Mock).mockReturnValue({
    data: [bento, contract],
    loading: false,
    error: null,
    refetch,
    remove,
    ...state,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
  remove.mockResolvedValue(undefined);
  mockFavorites();
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('FavoritesScreen', () => {
  // What the restyle introduces
  it('shows the title as a header and a card per favorite with its route and actions', async () => {
    await render(<FavoritesScreen />);
    expect(screen.getByRole('header', { name: 'Favorites' })).toBeOnTheScreen();
    expect(screen.getByText('Bento lunch (Food)')).toBeOnTheScreen();
    expect(screen.getByText('Signed contract (Document)')).toBeOnTheScreen();
    expect(screen.getByText('Raka Contoh · Small, 0.5 kg')).toBeOnTheScreen();
    expect(screen.getAllByText('From')).toHaveLength(2);
    expect(screen.getAllByText('To')).toHaveLength(2);
    expect(screen.getAllByText('Jl. Percobaan No. 88')).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Order again' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('joins From and To with the shared dotted line and draws the drop-off pin as an outline', async () => {
    await render(<FavoritesScreen />);
    expect(screen.getAllByTestId('route-connector', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByTestId('Ionicons:location-outline', { includeHiddenElements: true }).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByTestId('MaterialIcons:place', { includeHiddenElements: true })).toBeNull();
  });

  it('tells how to get a favorite while there is none', async () => {
    mockFavorites({ data: [] });
    await render(<FavoritesScreen />);
    expect(screen.getByText('No favorites yet')).toBeOnTheScreen();
    expect(screen.getByText(/choose Save to favorites/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'See my deliveries' }));
    expect(router.push).toHaveBeenCalledWith('/orders?tab=completed');
  });

  // Behaviour that must survive
  it('shows the order and its price before anything is ordered again', async () => {
    await render(<FavoritesScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Order again' })[1]);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/delivery-confirmation',
      params: {
        from: 'Jl. Contoh No. 10',
        to: 'Jl. Percobaan No. 88',
        receiver: 'Sari Contoh',
        packages: 'Small, 0.5 kg',
        packageSize: 'Small',
        packageWeight: '0.5',
        packageTypes: '["food"]',
        pickupDate: '',
        pickupTime: '',
      },
    });
  });

  it('asks before removing and removes only after the owner confirms', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await render(<FavoritesScreen />);
    await fireEvent.press(screen.getAllByRole('button', { name: 'Remove' })[0]);
    expect(alert).toHaveBeenCalledWith(
      'Remove Favorite',
      'Are you sure you want to remove this saved template?',
      expect.any(Array),
    );
    expect(remove).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await buttons.find((b) => b.text === 'Remove')!.onPress!();
    expect(remove).toHaveBeenCalledWith('f1');
    alert.mockRestore();
  });

  // States the artboard omits
  it('shows the load error with a Try again button', async () => {
    mockFavorites({ data: [], error: 'Network down' });
    await render(<FavoritesScreen />);
    expect(screen.getByText("Couldn't load your favorites")).toBeOnTheScreen();
    expect(screen.getByText('Network down')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows no empty state or error while loading', async () => {
    mockFavorites({ data: [], loading: true });
    await render(<FavoritesScreen />);
    expect(screen.queryByText('No favorites yet')).not.toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load your favorites")).not.toBeOnTheScreen();
  });

  it('keeps the last card clear of the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<FavoritesScreen />);
    const scroll = screen.getByTestId('favorites-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
  });
});
