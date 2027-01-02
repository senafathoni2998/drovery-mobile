import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { HelpSupportScreen } from '@/features/profile/screens/HelpSupportScreen/HelpSupportScreen';
import { useFAQ } from '@/features/profile/hooks/useFAQ';

jest.mock('@/features/profile/hooks/useFAQ', () => ({ useFAQ: jest.fn() }));
const mockEnv = { SUPPORT_EMAIL: 'support@example.test', SUPPORT_WHATSAPP: '' };
jest.mock('@/config/env', () => ({
  get ENV() {
    return mockEnv;
  },
}));

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

const faqs = [
  { question: 'How do I track a parcel?', answer: 'Open the Delivery tab and pick your order.' },
  { question: 'Can I change the receiver?', answer: 'Yes, until a drone is assigned.' },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockEnv.SUPPORT_WHATSAPP = '';
  (useRouter as jest.Mock).mockReturnValue(router);
  (useFAQ as jest.Mock).mockReturnValue({ data: faqs, loading: false, error: null, refetch: jest.fn() });
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('HelpSupportScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the greeting and both section headings', async () => {
    await render(<HelpSupportScreen />);
    expect(screen.getByRole('header', { name: 'Help and support' })).toBeOnTheScreen();
    expect(screen.getByText('How can we help you?')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Contact us' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Frequently asked questions' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('starts a conversation', async () => {
    await render(<HelpSupportScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /Message us/ }));
    expect(router.push).toHaveBeenCalledWith('/support-ticket');
  });

  it('names the search field and each question as a button that reports whether it is open', async () => {
    await render(<HelpSupportScreen />);
    expect(screen.getByLabelText('Search questions')).toBeOnTheScreen();
    const question = screen.getByRole('button', { name: 'How do I track a parcel?' });
    expect(question).toBeCollapsed();
    await fireEvent.press(question);
    expect(screen.getByRole('button', { name: 'How do I track a parcel?' })).toBeExpanded();
  });

  // Behaviour that must survive
  it('opens the mail app', async () => {
    await render(<HelpSupportScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Email us, support@example.test' }));
    expect(Linking.openURL).toHaveBeenCalledWith('mailto:support@example.test');
  });

  it('opens WhatsApp with the number that it shows, and only when there is one', async () => {
    await render(<HelpSupportScreen />);
    expect(screen.queryByText('WhatsApp')).toBeNull();
    await screen.unmount();
    mockEnv.SUPPORT_WHATSAPP = '+62 812-0000 9999';
    await render(<HelpSupportScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'WhatsApp, +62 812-0000 9999' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://wa.me/6281200009999');
  });

  it('shows an answer when its question is pressed and hides it when pressed again', async () => {
    await render(<HelpSupportScreen />);
    expect(screen.queryByText('Yes, until a drone is assigned.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Can I change the receiver?' }));
    expect(screen.getByText('Yes, until a drone is assigned.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Can I change the receiver?' }));
    expect(screen.queryByText('Yes, until a drone is assigned.')).toBeNull();
  });

  it('filters questions by what is typed and can clear the search', async () => {
    await render(<HelpSupportScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search questions'), 'receiver');
    expect(screen.getByRole('button', { name: 'Can I change the receiver?' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'How do I track a parcel?' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('button', { name: 'How do I track a parcel?' })).toBeOnTheScreen();
  });

  // States the artboard omits or only shows once
  it('says so when nothing matches the search', async () => {
    await render(<HelpSupportScreen />);
    await fireEvent.changeText(screen.getByLabelText('Search questions'), 'zzz');
    expect(screen.getByText('No results found for "zzz"')).toBeOnTheScreen();
  });

  it('falls back to the built-in questions while the API list is empty', async () => {
    (useFAQ as jest.Mock).mockReturnValue({ data: [], loading: false, error: null, refetch: jest.fn() });
    await render(<HelpSupportScreen />);
    expect(screen.getByRole('button', { name: 'How do I track my delivery?' })).toBeOnTheScreen();
  });

  it('lets the last question clear the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<HelpSupportScreen />);
    const scroll = screen.getByTestId('help-support-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24 + 24);
  });
});
