import { type ErrorBoundaryProps, Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { CrashView } from "@/components/ui/CrashView";
import { LaunchView } from "@/components/ui/LaunchView";
import { UnreachableView } from "@/components/ui/UnreachableView";
import { useAppFonts } from "@/components/ui/useAppFonts";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { notificationRoute } from "@/features/notifications/notificationRoute";
import { PushRegistrar } from "@/features/notifications/PushRegistrar";
import { LanguageSync } from "@/features/profile/components/LanguageSync";
import { onNotificationTap } from "@/services/notifications/push";
import { colors } from "@/styles/common";

// Keep the native splash screen up until Figtree is ready (see RootLayout), so no
// text is ever drawn in the system font first.
SplashScreen.preventAutoHideAsync();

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
  const { isAuthenticated, isLoading, isUnreachable, restoreSession, logout } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // Deciding before hydration finishes would bounce a signed-in user to /login
    // for a frame, which is the very thing this gate exists to prevent. The same goes
    // for a stored session that the server could not be asked about.
    if (isLoading || isUnreachable) return;

    const first = segments[0] ?? "";
    const isPublic = PUBLIC_SEGMENTS.has(first);

    if (!isAuthenticated && !isPublic) {
      router.replace("/login");
    } else if (isAuthenticated && AUTH_ONLY_SEGMENTS.has(first)) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isLoading, isUnreachable, segments, router]);

  // A tap on a notification can be what starts the app. It is followed once the app stands on a
  // screen of its own, so that there is one to go back to.
  const isSettled = isAuthenticated && !AUTH_ONLY_SEGMENTS.has(segments[0] ?? "");
  useEffect(() => {
    if (!isSettled) return;
    return onNotificationTap((data) => {
      const route = notificationRoute(data);
      if (route) router.navigate(route);
    });
  }, [isSettled, router]);

  if (isLoading) {
    return <LaunchView />;
  }
  if (isUnreachable) {
    return <UnreachableView onRetry={restoreSession} onLogout={logout} />;
  }

  return <>{children}</>;
}

/**
 * What a screen turns into when it fails while it is being drawn. Home first, and only then again:
 * the screen that failed would fail again with the same link.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <CrashView
      onRetry={() => {
        router.replace("/(tabs)");
        void retry();
      }}
    />
  );
}

/** Takes the native splash screen away, as soon as there is something to see behind it. */
function SplashOff() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return null;
}

export default function RootLayout() {
  // True once Figtree has loaded, or failed to (the app then runs on the system
  // font). Until then nothing is mounted, AuthGate included, and the native splash
  // screen stays up (preventAutoHideAsync above), so the first screen never appears
  // in one typeface and then jumps to another.
  const fontsReady = useAppFonts();

  return (
    <LanguageProvider>
      <AuthProvider>
        {/* Headers are white in both system themes, so the status bar icons stay dark. */}
        <StatusBar style="dark" />
        <PushRegistrar />
        <LanguageSync />
        {fontsReady ? (
          <>
            <SplashOff />
            <AuthGate>
              <Stack
                screenOptions={{
                  headerTransparent: true,
                  headerBackVisible: false,
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.background },
                }}
              />
            </AuthGate>
          </>
        ) : null}
      </AuthProvider>
    </LanguageProvider>
  );
}
