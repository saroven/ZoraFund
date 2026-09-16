import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, RegisterDevicePayload } from '../api/client';

const DEVICE_ID_KEY = '@zorafund_device_uuid_v1';

/**
 * Retrieves or generates a unique, persistent device UUID for this app installation.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  try {
    let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      // Generate a simple v4-like hex UUID
      deviceId = 'df-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now().toString(36);
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  } catch (error) {
    console.warn('[Notifications] Failed to access device ID from storage:', error);
    return 'df-fallback-' + Date.now();
  }
}

/**
 * Registers the current device and FCM push token with the backend API.
 * 
 * Flow:
 * 1. Obtains or generates persistent device UUID.
 * 2. On native mobile (iOS/Android) and Web, registers the device token so push alerts delivered by
 *    FcmService target active devices.
 * 3. Keeps session and push tokens in sync.
 */
export async function registerDeviceToken(fcmToken?: string): Promise<boolean> {
  try {
    const deviceId = await getOrCreateDeviceId();
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const deviceName = Platform.OS === 'web' ? 'Web Browser' : `ZoraFund ${Platform.OS.toUpperCase()} Device`;

    const token = fcmToken || `device-${platform}-${deviceId}`;

    const payload: RegisterDevicePayload = {
      device_id: deviceId,
      device_name: deviceName,
      platform,
      fcm_token: token,
      app_version: '1.0.0',
    };

    await api.registerDevice(payload);
    return true;
  } catch (error) {
    console.warn('[Notifications] Device registration non-critical notice:', error);
    return false;
  }
}

/**
 * Requests browser push notification permissions when running on Web / Android Chrome.
 */
export async function requestWebNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const deviceId = await getOrCreateDeviceId();
        await registerDeviceToken(`web-push-${deviceId}`);
        return true;
      }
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
