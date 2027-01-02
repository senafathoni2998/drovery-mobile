import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { notificationApi } from '@/features/notifications/services/notificationApi';
import { t } from '@/i18n';

let handlerConfigured = false;
/** The address of this phone, once the server sends every status change to it. */
let registered: string | null = null;
/** Somebody who said no is not asked again right after, when they sign in or choose a language. */
let asked = false;

/** For signing out: the server stops sending to this phone when it gets its address along. */
export function registeredPushToken(): string | null {
  return registered;
}

/**
 * Configures how notifications are presented while the app is foregrounded.
 * Idempotent — safe to call multiple times.
 */
export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Requests notification permission, obtains the Expo push token, and registers
 * it with the backend so it can deliver remote push on delivery status changes.
 *
 * Best-effort: returns null (without throwing) on simulators, in Expo Go, or
 * when permission is denied — the app still works, just without remote push.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  registered = null;
  try {
    configureNotificationHandler();

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: t('Delivery updates'),
        // False positive since expo-notifications 58: eslint-plugin-import cannot
        // see the enum through the package's re-export (it exists at runtime
        // and in the typings).
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.DEFAULT,
      });
      // The drone is there and waits for a code: shown on top of whatever is open. The server
      // sends the arrival, and nothing else, to this id.
      await Notifications.setNotificationChannelAsync('arrival', {
        name: t('Drone arrival'),
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted' && !asked) {
      asked = true;
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }
    if (status !== 'granted') return null;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    const token = tokenResponse?.data ?? null;

    if (token) {
      const platform = Platform.OS === 'ios' ? 'ios' : 'android';
      try {
        await notificationApi.registerDevice(token, platform);
        registered = token;
      } catch {
        // Token obtained but backend registration failed — non-fatal.
      }
    }

    return token;
  } catch {
    // Native module missing (simulator/Expo Go) or permission flow failed.
    return null;
  }
}

/**
 * Immediately presents a local notification (e.g. when the app detects a
 * delivery status change while foregrounded). Best-effort and never throws.
 * Stands in for the server on a phone it cannot reach; on any other, the same
 * news would come twice.
 */
export async function presentLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>,
): Promise<void> {
  if (registered) return;
  try {
    configureNotificationHandler();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: data ?? {} },
      trigger: null, // deliver now
    });
  } catch {
    // Ignore — local notifications are a nicety, not a requirement.
  }
}

/**
 * Hands over the data of every notification that is tapped, and of the one that started the app.
 * Returns how to stop that.
 */
export function onNotificationTap(open: (data: unknown) => void): () => void {
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (!response) return;
    Notifications.clearLastNotificationResponse(); // or it is found again as the last one
    open(response.notification.request.content.data);
  };
  try {
    handle(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(handle);
    return () => subscription.remove();
  } catch {
    return () => undefined; // Native module missing, like on the web.
  }
}
