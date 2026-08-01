import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/styles/common';

/**
 * Entry route. Renders nothing but a spinner: AuthGate in `app/_layout.tsx` decides
 * where to send you as soon as auth state is hydrated — tabs if you have a session,
 * login if you don't.
 *
 * This used to be `export { default } from './login'`, which made the sign-in form
 * the unconditional landing screen and discarded a valid session on every cold start.
 */
export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
    </View>
  );
}
