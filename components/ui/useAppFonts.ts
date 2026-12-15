import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import { setFigtreeAvailable } from '@/styles/fonts';

/**
 * Loads the five Figtree weights and says when the app may draw its screens.
 *
 * "Ready" also covers failure: if the files cannot be loaded the app must still
 * open, so text is switched to the system font (`setFigtreeAvailable(false)`)
 * BEFORE this returns true, which is why readiness is state set from the effect
 * and not derived during render.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!loaded && !error) return;
    if (error) setFigtreeAvailable(false);
    setReady(true);
  }, [loaded, error]);

  return ready;
}
