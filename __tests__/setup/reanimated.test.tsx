import React from 'react';
import { render, screen } from '@testing-library/react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text } from '@/components/ui/Text';

/**
 * Most screens animate their content in with react-native-reanimated. Its native
 * half does not exist under Jest, so `jest.config.js` points Jest at the resolver
 * the library ships (`react-native-reanimated/jest/resolver`). Without that line
 * every test that imports a screen dies on the import, before it can render.
 */
describe('react-native-reanimated under Jest', () => {
  it('renders a view with an entering animation and shows its children', async () => {
    await render(
      <Animated.View entering={FadeInDown.duration(300)} testID="animated">
        <Text>Animated content</Text>
      </Animated.View>,
    );

    expect(screen.getByTestId('animated')).toBeOnTheScreen();
    expect(screen.getByText('Animated content')).toBeOnTheScreen();
  });
});
