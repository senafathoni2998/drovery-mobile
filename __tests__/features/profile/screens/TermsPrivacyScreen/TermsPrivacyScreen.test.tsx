import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TermsPrivacyScreen } from '@/features/profile/screens/TermsPrivacyScreen/TermsPrivacyScreen';
import {
  formatEffectiveDate,
  LEGAL_META,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS,
} from '@/features/profile/screens/TermsPrivacyScreen/content';

const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn(), dismissAll: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  (useRouter as jest.Mock).mockReturnValue(router);
});

afterEach(() => {
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 });
});

describe('TermsPrivacyScreen', () => {
  // What the restyle introduces
  it('shows the title as a header, the update date and the footer contact', async () => {
    await render(<TermsPrivacyScreen />);
    expect(screen.getByRole('header', { name: 'Terms and privacy' })).toBeOnTheScreen();
    expect(screen.getByText(`Last updated ${formatEffectiveDate(LEGAL_META.effectiveDate)}`)).toBeOnTheScreen();
    expect(screen.getByText(LEGAL_META.contactEmail)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('offers the two documents as tabs and marks the open one as selected', async () => {
    await render(<TermsPrivacyScreen />);
    expect(screen.getByRole('button', { name: 'Terms of service' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Privacy policy' })).not.toBeSelected();
  });

  it('shows each section title as a button that reports whether it is open', async () => {
    await render(<TermsPrivacyScreen />);
    expect(screen.getByRole('button', { name: TERMS_SECTIONS[0].title })).toBeExpanded();
    expect(screen.getByRole('button', { name: TERMS_SECTIONS[1].title })).toBeCollapsed();
  });

  // Behaviour that must survive
  it('opens the first section of the terms and shows its text', async () => {
    await render(<TermsPrivacyScreen />);
    expect(screen.getByText(TERMS_SECTIONS[0].body)).toBeOnTheScreen();
    expect(screen.queryByText(TERMS_SECTIONS[1].body)).toBeNull();
  });

  it('opens another section when pressed and closes it when pressed again', async () => {
    await render(<TermsPrivacyScreen />);
    await fireEvent.press(screen.getByRole('button', { name: TERMS_SECTIONS[2].title }));
    expect(screen.getByText(TERMS_SECTIONS[2].body)).toBeOnTheScreen();
    expect(screen.queryByText(TERMS_SECTIONS[0].body)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: TERMS_SECTIONS[2].title }));
    expect(screen.queryByText(TERMS_SECTIONS[2].body)).toBeNull();
  });

  it('switches to the privacy policy and opens its first section', async () => {
    await render(<TermsPrivacyScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
    expect(screen.getByRole('button', { name: 'Privacy policy' })).toBeSelected();
    expect(screen.getByText(PRIVACY_SECTIONS[0].body)).toBeOnTheScreen();
    expect(screen.queryByText(TERMS_SECTIONS[0].body)).toBeNull();
    expect(screen.getByRole('button', { name: PRIVACY_SECTIONS[1].title })).toBeCollapsed();
  });

  it('re-opens the first section when the tab changes', async () => {
    await render(<TermsPrivacyScreen />);
    await fireEvent.press(screen.getByRole('button', { name: TERMS_SECTIONS[1].title }));
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Terms of service' }));
    expect(screen.getByText(TERMS_SECTIONS[0].body)).toBeOnTheScreen();
  });

  // States the artboard shows only as scrolled copies
  it('lets the last section clear the navigation bar', async () => {
    (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
    await render(<TermsPrivacyScreen />);
    const scroll = screen.getByTestId('terms-privacy-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24 + 24);
  });
});
