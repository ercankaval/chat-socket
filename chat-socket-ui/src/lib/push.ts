/**
 * Push-notification plumbing.
 *
 * - Sets the global foreground handler (shows banner + plays sound).
 * - Creates the Android "messages" channel.
 * - Asks for permission, fetches the Expo push token.
 * - Wires notification taps (foreground + background) into the intent layer.
 * - Exposes badge helpers.
 */

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  dispatchIntent,
  intentFromNotificationData,
  type Intent,
} from './intent';
import { log } from './logger';
import { setPendingIntent } from './pendingIntent';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/** Idempotent setup — safe to call multiple times. */
export async function configurePushChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('messages', {
    name: 'Messages',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#0a84ff',
  });
}

export type RegisterResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'simulator' | 'permission-denied' | 'no-project-id' | 'error' };

/**
 * Ask for permission and return the device's Expo push token.
 * Does NOT send the token anywhere — caller decides what to do with it.
 */
export async function registerForPushAsync(): Promise<RegisterResult> {
  if (!Device.isDevice) {
    log.info('push', 'skipping push register on simulator');
    return { ok: false, reason: 'simulator' };
  }

  await configurePushChannels();

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }
  if (status !== 'granted') {
    log.warn('push', 'permission denied');
    return { ok: false, reason: 'permission-denied' };
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    (Constants.manifest2 as { extra?: { eas?: { projectId?: string } } } | undefined)
      ?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  log.info('push', 'resolved projectId', { projectId: projectId ?? null });

  try {
    // If we found a projectId, pass it explicitly; otherwise let
    // expo-notifications try to resolve it from its own config snapshot.
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    log.info('push', 'got expo push token', { tokenPrefix: token.slice(0, 12) });
    return { ok: true, token };
  } catch (e) {
    log.error('push', 'getExpoPushTokenAsync failed', {
      message: (e as Error).message,
    });
    return { ok: false, reason: 'no-project-id' };
  }
}

/**
 * Subscribe to notification taps. The returned function unsubscribes.
 *
 * Handles three cases:
 *  1. App opened FROM a notification (cold start) — replayed via getLastNotificationResponseAsync.
 *  2. App running in background, user taps — addNotificationResponseReceivedListener.
 *  3. App foreground, notification arrives — handled by setNotificationHandler above.
 */
export function subscribeToNotificationTaps(opts: {
  isSignedIn: () => boolean;
}): () => void {
  const onIntent = (intent: Intent) => {
    if (opts.isSignedIn()) {
      dispatchIntent(intent);
    } else {
      log.info('push', 'deferring intent until sign-in', intent);
      setPendingIntent(intent);
    }
  };

  // Cold-start: replay the notification that launched the app, if any.
  Notifications.getLastNotificationResponseAsync().then((response) => {
    if (!response) return;
    const intent = intentFromNotificationData(response.notification.request.content.data);
    if (intent) {
      log.info('push', 'cold-start from notification', intent);
      onIntent(intent);
    }
  });

  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    const intent = intentFromNotificationData(response.notification.request.content.data);
    if (!intent) {
      log.debug('push', 'tap with no actionable data', {
        data: response.notification.request.content.data,
      });
      return;
    }
    onIntent(intent);
  });

  return () => sub.remove();
}

// ---------- Badge ----------

export async function setBadgeCount(n: number): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(Math.max(0, n));
  } catch (e) {
    log.warn('push', 'setBadgeCount failed', { message: (e as Error).message });
  }
}

export async function clearBadge(): Promise<void> {
  return setBadgeCount(0);
}
