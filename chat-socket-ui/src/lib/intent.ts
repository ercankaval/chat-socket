/**
 * Unified intent layer for deep links and push-notification taps.
 *
 * Both surfaces (a `chatsocket://...` URL and a notification `data` payload)
 * are normalised into the same `Intent` shape and dispatched through the
 * same router action. This keeps cold-start, warm-start, and push-tap flows
 * symmetrical.
 */

import * as Linking from 'expo-linking';
import { router } from 'expo-router';

import { log } from './logger';

export type Intent =
  | { type: 'chat'; chatId: string }
  | { type: 'new-chat' }
  | { type: 'new-group' };

/** Parse a deep-link URL into an Intent, or null if we don't handle it. */
export function intentFromUrl(url: string): Intent | null {
  let parsed: ReturnType<typeof Linking.parse>;
  try {
    parsed = Linking.parse(url);
  } catch (e) {
    log.warn('intent', 'parse failed', { url, message: (e as Error).message });
    return null;
  }

  // expo-linking strips the scheme; `hostname` is the first segment, `path`
  // is everything after it. For `chatsocket://chat/123`, hostname='chat',
  // path='123'.
  const host = parsed.hostname ?? '';
  const segments = (parsed.path ?? '').split('/').filter(Boolean);

  if (host === 'chat' && segments[0]) {
    return { type: 'chat', chatId: segments[0] };
  }
  if (host === 'new-chat') return { type: 'new-chat' };
  if (host === 'new-group') return { type: 'new-group' };

  return null;
}

/** Parse a push-notification `data` payload into an Intent. */
export function intentFromNotificationData(data: unknown): Intent | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;

  if (d.type === 'chat' && typeof d.chatId === 'string') {
    return { type: 'chat', chatId: d.chatId };
  }
  if (d.type === 'new-chat') return { type: 'new-chat' };
  if (d.type === 'new-group') return { type: 'new-group' };

  return null;
}

/** Dispatch an intent through expo-router. Caller is responsible for auth gating. */
export function dispatchIntent(intent: Intent): void {
  log.info('intent', 'dispatch', intent);
  switch (intent.type) {
    case 'chat':
      router.push(`/chat/${intent.chatId}`);
      return;
    case 'new-chat':
      router.push('/new-chat');
      return;
    case 'new-group':
      router.push('/new-group');
      return;
  }
}
