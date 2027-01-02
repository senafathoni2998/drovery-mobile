import { Keyboard } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';

it('knows whether the keyboard is there, and stops listening with the screen', async () => {
  const listeners: Record<string, () => void> = {};
  const remove = jest.fn();
  const listen = jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, listener: () => void) => {
    listeners[name] = listener;
    return { remove };
  }) as never);
  const { result, unmount } = await renderHook(() => useKeyboardOpen());
  expect(result.current).toBe(false);
  await act(async () => listeners.keyboardDidShow());
  expect(result.current).toBe(true);
  await act(async () => listeners.keyboardDidHide());
  expect(result.current).toBe(false);
  await unmount();
  expect(remove).toHaveBeenCalledTimes(2);
  listen.mockRestore();
});
