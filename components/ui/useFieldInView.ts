import { useEffect, useRef, type RefObject } from 'react';
import {
  Keyboard,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';

/** Room below the field: for the button that usually comes next. */
const BELOW = 88;
/** The page gets smaller first. */
const AFTER_MS = 120;

/**
 * Scrolls to the field that is being filled in when the keyboard comes up over it. Android only
 * does that for the next field, once the keyboard is there. Spread the result on the ScrollView.
 */
export function useFieldInView(scroll: RefObject<ScrollView | null>) {
  const offset = useRef(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const subscription = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      timer = setTimeout(() => {
        const page = scroll.current;
        const field = TextInput.State.currentlyFocusedInput();
        // Up to the keyboard, or to the bar with a button that stands on it.
        page?.getNativeScrollRef()?.measureInWindow((_x, pageY, _width, pageHeight) => {
          const end = Math.min(pageY + pageHeight, endCoordinates.screenY);
          field?.measureInWindow((_fieldX, y, _fieldWidth, height) => {
            const hidden = y + height + BELOW - end;
            if (hidden > 0) page.scrollTo({ y: offset.current + hidden, animated: true });
          });
        });
      }, AFTER_MS);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [scroll]);

  return {
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = nativeEvent.contentOffset.y;
    },
    scrollEventThrottle: 32,
  };
}
