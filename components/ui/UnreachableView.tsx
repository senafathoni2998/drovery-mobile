import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/styles/common';
import { announce } from './announce';
import { Button } from './Button';
import { LaunchArt } from './LaunchView';
import { Text } from './Text';

const TITLE = "Couldn't reach Drovery";
const MESSAGE = "You're still signed in. Check your internet connection. We'll keep trying.";

const RETRY_EVERY_MS = 10_000;
/** Without a signal a try fails at once. This long the button shows that it did try. */
const SHOW_TRYING_MS = 600;

export type UnreachableViewProps = {
  /** Resolves when the try is over. This view has been replaced by then if it worked. */
  onRetry: () => Promise<void>;
  onLogout: () => void;
};

/**
 * Takes the place of the whole app when there is a stored session but no answer from the
 * server: no signal, or the server is in trouble. It opens the app by itself once that is over.
 */
export function UnreachableView({ onRetry, onLogout }: UnreachableViewProps) {
  const insets = useSafeAreaInsets();
  const [trying, setTrying] = useState(false);

  const retry = useCallback(async () => {
    setTrying(true);
    await Promise.all([onRetry(), new Promise((resolve) => setTimeout(resolve, SHOW_TRYING_MS))]);
    setTrying(false);
  }, [onRetry]);

  useEffect(() => {
    if (trying) return;
    const timer = setTimeout(retry, RETRY_EVERY_MS);
    return () => clearTimeout(timer);
  }, [trying, retry]);

  // Read out when this appears and when a try that was asked for fails, not after every try.
  const readOut = useRef(true);
  useEffect(() => {
    if (trying || !readOut.current) return;
    readOut.current = false;
    announce(`${TITLE}. ${MESSAGE}`);
  }, [trying]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.middle, { paddingTop: 24 + insets.top }]}>
        <LaunchArt />
        <Text accessibilityRole="header" style={styles.title}>
          {TITLE}
        </Text>
        <Text style={styles.message}>{MESSAGE}</Text>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: 16 + insets.bottom }]}>
        <Button
          label="Try again"
          loading={trying}
          onPress={() => {
            readOut.current = true;
            void retry();
          }}
        />
        {/* Not during a try: that one could bring the session back while it is being ended. */}
        <Button label="Log out" variant="text" size="md" disabled={trying} onPress={onLogout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  middle: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    marginTop: 28,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    textAlign: 'center',
    color: colors.text.primary,
  },
  message: {
    marginTop: 8,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    color: colors.text.muted,
  },
  bottom: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
