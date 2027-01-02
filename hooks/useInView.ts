import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';

/** True while the screen is the one on top and the app is not in the background. */
export function useInView(): boolean {
  const isFocused = useIsFocused();
  const [isInBackground, setInBackground] = useState(AppState.currentState === 'background');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setInBackground(state === 'background'),
    );
    return () => subscription.remove();
  }, []);

  return isFocused && !isInBackground;
}
