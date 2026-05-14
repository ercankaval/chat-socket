/**
 * Holds a single "pending" intent that arrived while the user was signed out.
 * AuthRedirector consumes it once the user is signed in, replacing the default
 * post-login destination.
 */

import type { Intent } from './intent';

let pending: Intent | null = null;

export function setPendingIntent(intent: Intent): void {
  pending = intent;
}

export function consumePendingIntent(): Intent | null {
  const i = pending;
  pending = null;
  return i;
}

export function hasPendingIntent(): boolean {
  return pending !== null;
}
