import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  onNotificationTap,
  presentLocalNotification,
  registeredPushToken,
  registerForPushNotifications,
} from '@/services/notifications/push';
import { notificationApi } from '@/features/notifications/services/notificationApi';

jest.mock('@/features/notifications/services/notificationApi', () => ({
  notificationApi: { registerDevice: jest.fn().mockResolvedValue({ id: 'd1' }) },
}));

const mockedNotif = Notifications as jest.Mocked<typeof Notifications>;

describe('push notifications service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (mockedNotif.getPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (mockedNotif.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({
      data: 'ExponentPushToken[test-token]',
    });
  });

  describe('registerForPushNotifications', () => {
    it('registers the device token with the backend when permission is granted', async () => {
      const token = await registerForPushNotifications();

      expect(token).toBe('ExponentPushToken[test-token]');
      expect(notificationApi.registerDevice).toHaveBeenCalledWith(
        'ExponentPushToken[test-token]',
        expect.stringMatching(/^(ios|android)$/),
      );
    });

    it('knows the address of this phone only while the server sends to it', async () => {
      await registerForPushNotifications();
      expect(registeredPushToken()).toBe('ExponentPushToken[test-token]');
      (notificationApi.registerDevice as jest.Mock).mockRejectedValueOnce(new Error('No connection'));
      await registerForPushNotifications();
      expect(registeredPushToken()).toBeNull();
    });

    it('has a channel of its own for the arrival, shown on top of what is open', async () => {
      const os = Platform.OS;
      Platform.OS = 'android';
      await registerForPushNotifications();
      Platform.OS = os;

      // The server sends the arrival to the channel with this id.
      expect(mockedNotif.setNotificationChannelAsync).toHaveBeenCalledWith(
        'arrival',
        // eslint-disable-next-line import/namespace -- it is there, see push.ts
        expect.objectContaining({ importance: Notifications.AndroidImportance.HIGH }),
      );
    });

    it('registers nothing when permission is denied, and asks once while the app runs', async () => {
      (mockedNotif.getPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });
      (mockedNotif.requestPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      const token = await registerForPushNotifications();

      expect(token).toBeNull();
      expect(notificationApi.registerDevice).not.toHaveBeenCalled();

      // Choosing another language draws the app from the start. Android lets an app ask twice ever.
      await registerForPushNotifications();
      expect(mockedNotif.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    });

    it('degrades gracefully (returns null) if the native call throws', async () => {
      (mockedNotif.getPermissionsAsync as jest.Mock).mockRejectedValue(
        new Error('no native module'),
      );

      await expect(registerForPushNotifications()).resolves.toBeNull();
    });
  });

  describe('presentLocalNotification', () => {
    beforeEach(async () => {
      // A phone that gets nothing from the server
      (notificationApi.registerDevice as jest.Mock).mockRejectedValueOnce(new Error('offline'));
      await registerForPushNotifications();
    });

    it('leaves it to the server on a phone that gets its notifications', async () => {
      await registerForPushNotifications();
      await presentLocalNotification('Pickup In Progress', 'On the way');
      expect(mockedNotif.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('schedules an immediate local notification', async () => {
      await presentLocalNotification('Pickup In Progress', 'On the way', {
        deliveryId: 'd-1',
      });

      expect(mockedNotif.scheduleNotificationAsync).toHaveBeenCalledWith({
        content: {
          title: 'Pickup In Progress',
          body: 'On the way',
          data: { deliveryId: 'd-1' },
        },
        trigger: null,
      });
    });
  });

  describe('onNotificationTap', () => {
    const tap = (data: unknown) =>
      ({ notification: { request: { content: { data } } } }) as unknown as Notifications.NotificationResponse;
    const last = mockedNotif.getLastNotificationResponse as jest.Mock;
    const listen = mockedNotif.addNotificationResponseReceivedListener as jest.Mock;

    it('hands over the tap that started the app, once', () => {
      const open = jest.fn();
      last.mockReturnValueOnce(tap({ deliveryId: 'd-1' }));
      onNotificationTap(open);
      expect(open).toHaveBeenCalledWith({ deliveryId: 'd-1' });
      expect(mockedNotif.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    });

    it('hands over every tap after that, until it is told to stop', () => {
      const open = jest.fn();
      const remove = jest.fn();
      listen.mockReturnValueOnce({ remove });
      const stop = onNotificationTap(open);
      expect(open).not.toHaveBeenCalled();
      listen.mock.calls[0][0](tap({ deliveryId: 'd-2' }));
      expect(open).toHaveBeenCalledWith({ deliveryId: 'd-2' });
      expect(mockedNotif.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
      stop();
      expect(remove).toHaveBeenCalledTimes(1);
    });

    it('does nothing where there are no notifications, like on the web', () => {
      last.mockImplementationOnce(() => {
        throw new Error('not available');
      });
      expect(() => onNotificationTap(jest.fn())()).not.toThrow();
    });
  });
});
