import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { render, renderHook, screen } from '@testing-library/react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenScroll, useBottomPadding } from '@/components/ui/ScreenScroll';

/** The style of the view that wraps the scroll view's children. */
const content = () => StyleSheet.flatten(screen.getByTestId('scroll').props.contentContainerStyle) ?? {};

const withInset = (bottom: number) =>
  (useSafeAreaInsets as jest.Mock).mockReturnValue({ top: 0, bottom, left: 0, right: 0 });

afterEach(() => withInset(0));

describe('ScreenScroll', () => {
  it('ends its content 24 dp above the bottom edge', async () => {
    await render(
      <ScreenScroll testID="scroll">
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(content().paddingBottom).toBe(24);
  });

  it('adds the bottom safe-area inset, so the last element clears the navigation bar', async () => {
    withInset(24);
    await render(
      <ScreenScroll testID="scroll">
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(content().paddingBottom).toBe(48);
  });

  it('takes the space below the content from `bottom`', async () => {
    withInset(24);
    await render(
      <ScreenScroll testID="scroll" bottom={16}>
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(content().paddingBottom).toBe(40);
  });

  it("keeps the inset when the caller's style sets its own bottom padding", async () => {
    withInset(24);
    await render(
      <ScreenScroll testID="scroll" contentContainerStyle={{ padding: 16, paddingBottom: 0 }}>
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(content()).toMatchObject({ padding: 16, paddingBottom: 48 });
  });

  it('lets short content fill the screen', async () => {
    await render(
      <ScreenScroll testID="scroll">
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(content().flexGrow).toBe(1);
  });

  it('lets a tap reach a button while the keyboard is open, unless told otherwise', async () => {
    await render(
      <ScreenScroll testID="scroll">
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(screen.getByTestId('scroll')).toHaveProp('keyboardShouldPersistTaps', 'handled');

    await render(
      <ScreenScroll testID="strict" keyboardShouldPersistTaps="never">
        <View />
      </ScreenScroll>,
    );
    expect(screen.getByTestId('strict')).toHaveProp('keyboardShouldPersistTaps', 'never');
  });

  it('hands its ref to the scroll view', async () => {
    const ref = React.createRef<ScrollView>();
    await render(
      <ScreenScroll ref={ref} testID="scroll">
        <View testID="child" />
      </ScreenScroll>,
    );
    expect(typeof ref.current?.scrollTo).toBe('function');
  });
});

describe('useBottomPadding', () => {
  it('is the given space plus the bottom safe-area inset', async () => {
    withInset(24);
    const { result } = await renderHook(() => useBottomPadding(12));
    expect(result.current).toBe(36);
  });

  it('defaults to 24 dp of space', async () => {
    const { result } = await renderHook(() => useBottomPadding());
    expect(result.current).toBe(24);
  });
});
