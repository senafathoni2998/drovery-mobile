import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Whether the keyboard takes up half of the screen, so that what is less important can make room. */
export function useKeyboardOpen(): boolean {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setIsOpen(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setIsOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return isOpen;
}
