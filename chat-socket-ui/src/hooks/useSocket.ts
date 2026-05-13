import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { getSocket, onSocketChange } from '@/lib/socket';

/**
 * Returns the live socket whenever it's connected, or null otherwise.
 * Re-renders the component on connect/disconnect/replacement so that
 * `useEffect` blocks depending on the socket fire at the right time.
 */
export function useSocket(): Socket | null {
  const [sock, setSock] = useState<Socket | null>(() => {
    const s = getSocket();
    return s && s.connected ? s : null;
  });

  useEffect(() => {
    const update = () => {
      const s = getSocket();
      setSock(s && s.connected ? s : null);
    };
    update();
    return onSocketChange(update);
  }, []);

  return sock;
}
