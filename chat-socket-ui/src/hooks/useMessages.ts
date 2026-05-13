import { useCallback, useEffect, useState } from 'react';

import { conversations as convoApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import type { Message } from '@/lib/types';

/**
 * Loads message history for a conversation, joins the socket room, and appends
 * any `message:new` events that come in for this conversation.
 */
export function useMessages(conversationId: string | undefined) {
  const socket = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!conversationId) return;
    try {
      const data = await convoApi.messages(conversationId);
      setMessages(data);
    } catch {
      // surface via the UI separately if needed
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    setLoading(true);
    load();
  }, [conversationId, load]);

  // Subscribe to live messages for this conversation. We DON'T emit
  // `conversation:leave` on unmount — `useConversations` keeps us joined
  // to every conversation room so the chat list keeps receiving updates.
  useEffect(() => {
    if (!socket || !conversationId) return;

    socket.emit('conversation:join', { id: conversationId });
    socket.emit('conversation:read', { id: conversationId });

    const onNew = (msg: Message) => {
      if (msg.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
      );
      socket.emit('conversation:read', { id: conversationId });
    };

    socket.on('message:new', onNew);
    return () => {
      socket.off('message:new', onNew);
    };
  }, [socket, conversationId]);

  const send = useCallback(
    (content: string) => {
      if (!conversationId) return Promise.resolve(null);
      if (!socket) return Promise.reject(new Error('Not connected'));
      return new Promise<Message | { error: string }>((resolve) => {
        socket.emit(
          'message:send',
          { conversationId, content },
          (ack: Message | { error: string }) => resolve(ack),
        );
      });
    },
    [socket, conversationId],
  );

  return { messages, loading, reload: load, send };
}
