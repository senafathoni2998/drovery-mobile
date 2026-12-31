import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { FadeInDown, SlideOutDown, useReducedMotion } from 'react-native-reanimated';
import { Animated, Text } from '@/components/ui';

// The phone's "Remove animations" setting. Reanimated reads it once, at app start.
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: jest.fn(),
}));
const animationsOff = useReducedMotion as jest.MockedFunction<typeof useReducedMotion>;

const entering = FadeInDown.duration(300);
const exiting = SlideOutDown;

const renderCard = () =>
  render(
    <Animated.View testID="card" style={{ padding: 8 }} entering={entering} exiting={exiting}>
      <Text>Quick actions</Text>
    </Animated.View>,
  );

describe('Animated.View', () => {
  it('animates in and out while the phone allows animations', async () => {
    animationsOff.mockReturnValue(false);
    await renderCard();
    expect(screen.getByTestId('card')).toHaveProp('entering', entering);
    expect(screen.getByTestId('card')).toHaveProp('exiting', exiting);
  });

  // Reanimated hides an entering view until its animation runs. With animations off that
  // is a single frame, which Android can lose, and the view would stay invisible.
  it('has no animation to wait for when the phone turns animations off', async () => {
    animationsOff.mockReturnValue(true);
    await renderCard();
    expect(screen.getByTestId('card').props.entering).toBeUndefined();
    expect(screen.getByTestId('card').props.exiting).toBeUndefined();
  });

  it.each([true, false])('keeps its style and content (animations off: %s)', async (off) => {
    animationsOff.mockReturnValue(off);
    await renderCard();
    expect(screen.getByTestId('card')).toHaveStyle({ padding: 8 });
    expect(screen.getByText('Quick actions')).toBeOnTheScreen();
  });
});
