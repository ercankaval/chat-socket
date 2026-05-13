import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL;
if (!SOCKET_URL) {
  throw new Error('Missing EXPO_PUBLIC_SOCKET_URL in .env');
}

let socket: Socket | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

/** Subscribe to socket lifecycle changes (connect / disconnect / replace). */
export function onSocketChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Open (or return the existing) singleton Socket.IO connection authenticated
 * with the given JWT. The server reads the token from the `token` query param.
 */
export function connectSocket(token: string): Socket {
  if (socket && socket.connected) return socket;
  if (socket) socket.disconnect();

  socket = io(SOCKET_URL!, {
    query: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10_000,
  });

  socket.on('connect', () => {
    if (__DEV__) console.log('[socket] connected', socket?.id);
    notify();
  });
  socket.on('disconnect', (reason) => {
    if (__DEV__) console.log('[socket] disconnected', reason);
    notify();
  });
  socket.on('connect_error', (err) => {
    if (__DEV__) console.warn('[socket] connect_error', err.message);
  });

  // Notify once now in case some consumer already had the previous (disconnected)
  // socket reference — they should re-subscribe to the new one.
  notify();

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    notify();
  }
}
