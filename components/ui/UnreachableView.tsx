import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { colors } from '@/styles/common';
import { announce } from './announce';
import { Button } from './Button';
import { LaunchArt } from './LaunchView';
import { Text } from './Text';

const title = () => t("Couldn't reach Drovery");
const message = () =>
  t("You're still signed in. Check your internet connection. We'll keep trying.");

const RETRY_EVERY_MS = 10_000;
/** Without a signal a try fails at once. This long the button shows that it did try. */
const SHOW_TRYING_MS = 600;

export type UnreachableViewProps = {
  /** Resolves when the try is over. This view has been replaced by then if it worked. */
  onRetry: () => Promise<void>;
  /** Resolves when the session is gone. The server is told first, and may be slow to answer. */
  onLogout: () => Promise<void>;
};

/**
 * Takes the place of the whole app when there is a stored session but no answer from the
 * server: no signal, or the server is in trouble. It opens the app by itself once that is over.
 */
export function UnreachableView({ onRetry, onLogout }: UnreachableViewProps) {
  const insets = useSafeAreaInsets();
  // One at a time: a try could bring the session back while it is being ended.
  const [busy, setBusy] = useState<'retry' | 'logout' | null>(null);

  const retry = useCallback(async () => {
    setBusy('retry');
    await Promise.all([onRetry(), new Promise((resolve) => setTimeout(resolve, SHOW_TRYING_MS))]);
    setBusy(null);
  }, [onRetry]);

  const logOut = async () => {
    setBusy('logout');
    await onLogout();
    setBusy(null);
  };

  useEffect(() => {
    if (busy) return;
    const timer = setTimeout(retry, RETRY_EVERY_MS);
    return () => clearTimeout(timer);
  }, [busy, retry]);

  // Read out when this appears and when a try that was asked for fails, not after every try.
  const readOut = useRef(true);
  useEffect(() => {
    if (busy || !readOut.current) return;
    readOut.current = false;
    announce(`${title()}. ${message()}`);
  }, [busy]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.middle, { paddingTop: 24 + insets.top }]}>
        <LaunchArt />
        <Text accessibilityRole="header" style={styles.title}>
          {title()}
        </Text>
        <Text style={styles.message}>{message()}</Text>
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: 16 + insets.bottom }]}>
        <Button
          label={t('Try again')}
          loading={busy === 'retry'}
          disabled={busy === 'logout'}
          onPress={() => {
            readOut.current = true;
            void retry();
          }}
        />
        <Button
          label={t('Log out')}
          variant="text"
          size="md"
          loading={busy === 'logout'}
          disabled={busy === 'retry'}
          onPress={() => void logOut()}
        />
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
