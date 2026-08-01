import { Stack, useRouter, useSegments } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { PushRegistrar } from "@/features/notifications/PushRegistrar";
import { colors } from "@/styles/common";

/**
 * Route segments reachable WITHOUT a session. Everything else sits behind the gate.
 * `""` is the index route.
 */
const PUBLIC_SEGMENTS = new Set([
  // NOTE: "" (the index route) is deliberately NOT here. index renders only a
  // spinner and is a pure redirect target, so marking it public made it a dead end:
  // a signed-out cold start landed on "", the gate saw "public, nothing to do", and
  // the user stared at that spinner forever with /login unreachable. Leaving it out
  // means index always falls through to one branch or the other.
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "verify-email",
  "terms-privacy",
]);

/** Segments an already-authenticated user should never be left sitting on. */
const AUTH_ONLY_SEGMENTS = new Set(["", "login", "signup"]);

/**
 * The app's single authority on "may this route be shown".
 *
 * It replaces two separate bugs with one mechanism:
 *
 *  - `app/index.tsx` was `export { default } from './login'`, so the entry route was
 *    unconditionally the sign-in form and a cold start threw away a valid session.
 *  - On refresh-token expiry AuthContext cleared its state but nothing navigated, so
 *    the user was left on an authenticated screen — with a 4-second tracking poll
 *    still firing — until they killed the app.
 *
 * Both are the same question, so both are answered here: when auth state and the
 * current route disagree, the route moves.
 */
function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Deciding before hydration finishes would bounce a signed-in user to /login
    // for a frame, which is the very thing this gate exists to prevent.
    if (isLoading) return;

    const first = segments[0] ?? "";
    const isPublic = PUBLIC_SEGMENTS.has(first);

    if (!isAuthenticated && !isPublic) {
      router.replace("/login");
    } else if (isAuthenticated && AUTH_ONLY_SEGMENTS.has(first)) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isLoading, segments, router]);

  if (isLoading) {
    return (
      <View style={splash.root}>
        <ActivityIndicator size="large" color={colors.primary.DEFAULT} />
      </View>
    );
  }

  return <>{children}</>;
}

const splash = {
  root: {
    flex: 1,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.background,
  },
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <PushRegistrar />
      <AuthGate>
        <Stack
          screenOptions={{
            headerTransparent: true,
            headerBackVisible: false,
            headerShown: false,
          }}
        />
      </AuthGate>
    </AuthProvider>
  );
}
