import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, type RegisterDevicePayload } from '../api/client';
import { generateUuid } from './uuid';

const DEVICE_ID_KEY = '@zorafund_device_uuid_v1';

/**
 * Retrieves or generates a unique, persistent device UUID for this app installation.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  try {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = generateUuid();
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  } catch (error) {
    console.warn('[Notifications] Failed to access device ID from storage:', error);
    return `df-fallback-${generateUuid()}`;
  }
}

function appVersion(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Constants = require('expo-constants').default;
    return Constants?.expoConfig?.version ?? Constants?.manifest?.version ?? '1.0.0';
  } catch {
    return '1.0.0';
  }
}

/**
 * Registers the current device with the backend API.
 *
 * When a real push token is available it is sent as `fcm_token`. When it is
 * NOT (native push via expo-notifications is not integrated yet), the field
 * is omitted — the backend records the device heartbeat with
 * `fcm_registered: false` and skips it at send time. Fabricating a
 * `device-<platform>-<id>` pseudo-token is forbidden: it would be stored
 * as a deliverable push token and fail at send time.
 *
 * Flow:
 * 1. Obtains or generates persistent device UUID.
 * 2. Registers the device heartbeat so `devices()` counts stay accurate.
 * 3. Push delivery activates automatically once a real token is supplied.
 */
export async function registerDeviceToken(fcmToken?: string): Promise<boolean> {
  try {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
      // Web has its own permission flow (requestWebNotificationPermission).
      // Previously web was mislabeled as android here.
      return false;
    }
    const deviceId = await getOrCreateDeviceId();
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const deviceName = `ZoraFund ${Platform.OS.toUpperCase()} Device`;

    const payload: RegisterDevicePayload = {
      device_id: deviceId,
      device_name: deviceName,
      platform,
      app_version: appVersion(),
    };
    if (fcmToken) {
      payload.fcm_token = fcmToken;
    }

    await api.registerDevice(payload);
    return true;
  } catch (error) {
    console.warn('[Notifications] Device registration non-critical notice:', error);
    return false;
  }
}

/**
 * Requests browser push notification permissions when running on Web.
 * Returns the permission outcome only — no pseudo-token is registered
 * with the backend (web push delivery infra does not exist yet).
 */
export async function requestWebNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.warn('[Notifications] Web notification permission request error:', error);
    }
  }
  return false;
}

/**
 * Triggers a native system notification on Web / Android Chrome if permissions are granted.
 */
export function triggerBrowserNotification(title: string, body: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/assets/icon.png',
        });
        return;
      } catch (error) {
        // Fallback for Android Chrome which may require ServiceWorkerRegistration.showNotification()
      }
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, {
            body,
            icon: '/assets/icon.png',
          }).catch(() => {});
        })
        .catch(() => {});
    }
  }
}
