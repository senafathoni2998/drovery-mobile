import { renderHook } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import { useAppFonts } from '@/components/ui/useAppFonts';
import { font, setFigtreeAvailable } from '@/styles/fonts';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));
// The font files are binary assets; the hook only passes them through.
jest.mock('@expo-google-fonts/figtree/400Regular', () => ({ Figtree_400Regular: 1 }));
jest.mock('@expo-google-fonts/figtree/500Medium', () => ({ Figtree_500Medium: 2 }));
jest.mock('@expo-google-fonts/figtree/600SemiBold', () => ({ Figtree_600SemiBold: 3 }));
jest.mock('@expo-google-fonts/figtree/700Bold', () => ({ Figtree_700Bold: 4 }));
jest.mock('@expo-google-fonts/figtree/800ExtraBold', () => ({ Figtree_800ExtraBold: 5 }));

const mockUseFonts = useFonts as jest.Mock;

afterEach(() => setFigtreeAvailable(true));

describe('useAppFonts', () => {
  it('asks for the five Figtree weights under the names the styles use', async () => {
    mockUseFonts.mockReturnValue([false, null]);
    await renderHook(() => useAppFonts());
    expect(mockUseFonts).toHaveBeenCalledWith({
      Figtree_400Regular: 1,
      Figtree_500Medium: 2,
      Figtree_600SemiBold: 3,
      Figtree_700Bold: 4,
      Figtree_800ExtraBold: 5,
    });
  });

  it('is not ready while the fonts are still loading', async () => {
    mockUseFonts.mockReturnValue([false, null]);
    const { result } = await renderHook(() => useAppFonts());
    expect(result.current).toBe(false);
  });

  it('is ready once the fonts have loaded, and text uses them', async () => {
    mockUseFonts.mockReturnValue([true, null]);
    const { result } = await renderHook(() => useAppFonts());
    expect(result.current).toBe(true);
    expect(font('700')).toEqual({ fontFamily: 'Figtree_700Bold', fontWeight: 'normal' });
  });

  it('is also ready when loading failed, with text falling back to system weights', async () => {
    mockUseFonts.mockReturnValue([false, new Error('asset missing')]);
    const { result } = await renderHook(() => useAppFonts());
    expect(result.current).toBe(true);
    expect(font('700')).toEqual({ fontWeight: '700' });
  });
});
