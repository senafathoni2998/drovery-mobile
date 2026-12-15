import React from 'react';
import { Platform } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { TabLabel, tabAccessibilityLabel, tabBarOptions } from '@/components/ui/tabBar';
import { palette } from '@/styles/common';

describe('tabBarOptions', () => {
  it('is a flat white bar with a hairline on top', () => {
    const { tabBarStyle } = tabBarOptions(0);
    expect(tabBarStyle).toMatchObject({
      backgroundColor: palette.white,
      borderTopWidth: 1,
      borderTopColor: palette.hairline,
      elevation: 0,
      shadowOpacity: 0,
    });
  });

  it('leaves room for 52 dp items between 6 dp above and 10 dp below', () => {
    const { tabBarStyle } = tabBarOptions(0);
    expect(tabBarStyle).toMatchObject({ height: 69, paddingTop: 6, paddingBottom: 10, paddingHorizontal: 12 });
  });

  it('grows by the bottom safe-area inset instead of sitting under the system bar', () => {
    const { tabBarStyle } = tabBarOptions(24);
    expect(tabBarStyle).toMatchObject({ height: 93, paddingBottom: 34 });
  });

  it('tints the active tab dark green and the others muted', () => {
    expect(tabBarOptions(0)).toMatchObject({
      tabBarActiveTintColor: palette.greenDark,
      tabBarInactiveTintColor: palette.inkMuted,
      headerShown: false,
    });
  });
});

describe('TabLabel', () => {
  it('is extra bold when its tab is focused', async () => {
    await render(<TabLabel focused color={palette.greenDark}>Delivery</TabLabel>);
    expect(screen.getByText('Delivery')).toHaveStyle({
      fontFamily: 'Figtree_800ExtraBold',
      fontSize: 12,
      lineHeight: 16,
      color: palette.greenDark,
    });
  });

  it('is semibold otherwise', async () => {
    await render(<TabLabel focused={false} color={palette.inkMuted}>Home</TabLabel>);
    expect(screen.getByText('Home')).toHaveStyle({ fontFamily: 'Figtree_600SemiBold', color: palette.inkMuted });
  });
});

describe('tabAccessibilityLabel', () => {
  // A function `tabBarLabel` stops React Navigation building this label itself.
  it('says the title and the position on iOS, as React Navigation does for a plain label', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    expect(tabAccessibilityLabel('Home', 0, 3)).toBe('Home, tab, 1 of 3');
    expect(tabAccessibilityLabel('Profile', 2, 3)).toBe('Profile, tab, 3 of 3');
  });

  it('is left to the system on Android, as React Navigation leaves it', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    expect(tabAccessibilityLabel('Home', 0, 3)).toBeUndefined();
  });
});
