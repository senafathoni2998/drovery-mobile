import React, { useImperativeHandle, useRef, type Ref } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFieldInView } from './useFieldInView';

/**
 * The bottom padding for scrollable content that runs down to the screen edge: the
 * space you want under the last element plus the bottom safe-area inset, so that
 * element clears the gesture or navigation bar. Use it for a `FlatList`'s
 * `contentContainerStyle`; a plain scrolling page can use `ScreenScroll`.
 *
 * Not for screens that end in a `BottomBar` or sit above the tab bar: those own the
 * inset already.
 */
export function useBottomPadding(base = 24): number {
  return base + useSafeAreaInsets().bottom;
}

export type ScreenScrollProps = ScrollViewProps & {
  /** Space under the last element, before the safe-area inset is added. */
  bottom?: number;
  ref?: Ref<ScrollView>;
};

/**
 * A scrolling page that owns the bottom safe-area inset. Short content still fills
 * the screen, and a tap reaches a button while the keyboard is open.
 *
 * Set the space under the content with `bottom`, not with `paddingBottom` in
 * `contentContainerStyle`: the inset is applied last so it cannot be lost.
 */
export function ScreenScroll({
  bottom = 24,
  contentContainerStyle,
  children,
  ref,
  onScroll,
  ...rest
}: ScreenScrollProps) {
  const paddingBottom = useBottomPadding(bottom);
  const scroll = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => scroll.current as ScrollView);
  const field = useFieldInView(scroll);

  return (
    <ScrollView
      ref={scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={field.scrollEventThrottle}
      {...rest}
      onScroll={(event) => {
        field.onScroll(event);
        onScroll?.(event);
      }}
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle, { paddingBottom }]}
    >
      {children}
    </ScrollView>
  );
}
