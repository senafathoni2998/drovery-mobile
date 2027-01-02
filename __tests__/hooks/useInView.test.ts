import { act, renderHook } from '@testing-library/react-native';
import { useIsFocused } from 'expo-router';
import { AppState, type AppStateStatus } from 'react-native';
import { useInView } from '@/hooks/useInView';

describe('useInView', () => {
  const remove = jest.fn();
  let change: (state: AppStateStatus) => void;

  beforeEach(() => {
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
      change = listener as typeof change;
      return { remove };
    });
    (useIsFocused as jest.Mock).mockReturnValue(true);
  });
  afterEach(() => jest.restoreAllMocks());

  it('is true only on the screen on top', async () => {
    const { result, rerender } = await renderHook(() => useInView());
    expect(result.current).toBe(true);

    (useIsFocused as jest.Mock).mockReturnValue(false);
    await rerender(undefined);
    expect(result.current).toBe(false);
  });

  it('is false while the app is in the background', async () => {
    const { result, unmount } = await renderHook(() => useInView());

    await act(async () => change('background'));
    expect(result.current).toBe(false);
    await act(async () => change('active'));
    expect(result.current).toBe(true);
    // Behind a system dialog, say. The screen can still be seen.
    await act(async () => change('inactive'));
    expect(result.current).toBe(true);

    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
