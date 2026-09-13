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
 * Registers the current device with the backend API.
 * Safely degrades on Web without throwing errors.
 */
export async function registerDeviceToken(fcmToken?: string): Promise<boolean> {
  try {
    const deviceId = await getOrCreateDeviceId();
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const deviceName = Platform.OS === 'web' ? 'Web Browser' : `ZoraFund ${Platform.OS.toUpperCase()} Client`;

    const payload: RegisterDevicePayload = {
      device_id: deviceId,
      device_name: deviceName,
      platform,
      fcm_token: fcmToken,
      app_version: '1.0.0',
    };

    await api.registerDevice(payload);
    return true;
  } catch (error) {
    console.warn('[Notifications] Device registration non-critical failure:', error);
    return false;
  }
}
