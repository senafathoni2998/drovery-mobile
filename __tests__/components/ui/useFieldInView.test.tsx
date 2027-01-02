import React from 'react';
import { Keyboard, ScrollView, TextInput } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ScreenScroll, Text } from '@/components/ui';

const at = (y: number, height: number) => ({
  measureInWindow: (say: (...place: number[]) => void) => say(0, y, 300, height),
});

/** The keyboard starts at 1000. The page ends there, or above a bar that stands on the keyboard. */
const openOver = async (y: number, pageEnd = 1000) => {
  const field = at(y, 50);
  jest.spyOn(ScrollView.prototype, 'getNativeScrollRef').mockReturnValue(at(100, pageEnd - 100) as never);
  const focused = jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(field as never);
  await act(async () => {
    show({ endCoordinates: { screenY: 1000 } });
    jest.advanceTimersByTime(200);
  });
  focused.mockRestore();
};
let show: (event: unknown) => void;
const remove = jest.fn();
let scrollTo: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  remove.mockClear();
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((_name: string, listener: typeof show) => {
    show = listener;
    return { remove };
  }) as never);
  scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => undefined);
  scrollTo.mockClear();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const onScroll = jest.fn();
const open = () =>
  render(
    <ScreenScroll testID="page" onScroll={onScroll}>
      <Text>A form</Text>
    </ScreenScroll>,
  );

describe('useFieldInView', () => {
  it('scrolls a field that the keyboard covers above it, with room for the button below', async () => {
    await open();
    await openOver(980);
    expect(scrollTo).toHaveBeenCalledWith({ y: 980 + 50 + 88 - 1000, animated: true });
  });

  it('scrolls it above a bar that stands on the keyboard as well', async () => {
    await open();
    await openOver(980, 920);
    expect(scrollTo).toHaveBeenCalledWith({ y: 980 + 50 + 88 - 920, animated: true });
  });

  it('scrolls on from where the page is', async () => {
    await open();
    await fireEvent.scroll(screen.getByTestId('page'), { nativeEvent: { contentOffset: { y: 300 } } });
    await openOver(980);
    expect(scrollTo).toHaveBeenCalledWith({ y: 300 + 118, animated: true });
    // The page that uses it hears of it as well.
    expect(onScroll).toHaveBeenCalledTimes(1);
  });

  it('leaves the page where it is when the field is in view, or when there is none', async () => {
    await open();
    await openOver(600);
    await act(async () => {
      show({ endCoordinates: { screenY: 1000 } });
      jest.advanceTimersByTime(200);
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('stops listening when the page is closed', async () => {
    const { unmount } = await open();
    await unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
