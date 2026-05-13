import { useCallback, useEffect, useState } from 'react';

import { conversations as convoApi, users as usersApi } from '@/lib/api';
import { useSocket } from '@/hooks/useSocket';
import type { Conversation, Message, UserSummary } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';

export type ConversationListItem = Conversation & {
  /** computed display title (group name, or the other member's name for DMs) */
  title: string;
  /** last message preview, if any */
  lastMessage: Pick<Message, 'id' | 'content' | 'createdAt' | 'senderId'> | null;
};

/**
 * Loads the list once (REST), then keeps it fresh by:
 *  - listening for `message:new` and re-sorting on the fly
 *  - re-fetching when a new conversation appears (handled by callers via refresh())
 */
export function useConversations() {
  const { user } = useAuth();
  const socket = useSocket();
  const [items, setItems] = useState<ConversationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const [convos, allUsers] = await Promise.all([convoApi.list(), usersApi.list()]);
      const usersById = new Map<string, UserSummary>(allUsers.map((u) => [u.id, u]));
      usersById.set(user.id, user);

      // Fetch the latest message for each conversation in parallel. For a small
      // dataset this is fine; switch to a server-side bulk endpoint later.
      const lasts = await Promise.all(
        convos.map(async (c) => {
          const msgs = await convoApi.messages(c.id, 1).catch(() => [] as Message[]);
          return msgs.length > 0 ? msgs[msgs.length - 1] : null;
        }),
      );

      const enriched: ConversationListItem[] = convos.map((c, i) => {
        const title =
          c.type === 'GROUP'
            ? c.name ?? 'Group'
            : usersById.get(c.memberIds.find((id) => id !== user.id) ?? '')?.displayName ??
              'Unknown';
        return { ...c, title, lastMessage: lasts[i] };
      });

      enriched.sort((a, b) => {
        const ta = a.lastMessage?.createdAt ?? a.updatedAt;
        const tb = b.lastMessage?.createdAt ?? b.updatedAt;
        return tb - ta;
      });
      setItems(enriched);
      setError(null);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refresh();
  }, [user, refresh]);

  // React to new messages live and to new conversations being created.
  // The server pushes both to our personal user-room, so no join needed.
  useEffect(() => {
    if (!socket || !user) return;

    let unknownConvFetchInFlight: Promise<void> | null = null;

    const onNew = (msg: Message) => {
      let isKnown = false;
      setItems((prev) => {
        const idx = prev.findIndex((c) => c.id === msg.conversationId);
        if (idx === -1) {
          // Conversation not yet in our list. We'll fetch its metadata below;
          // for now leave the list untouched.
          return prev;
        }
        isKnown = true;
        const updated: ConversationListItem = {
          ...prev[idx],
          lastMessage: {
            id: msg.id,
            content: msg.content,
            createdAt: msg.createdAt,
            senderId: msg.senderId,
          },
          updatedAt: msg.createdAt,
        };
        const next = [...prev];
        next.splice(idx, 1);
        next.unshift(updated);
        return next;
      });

      // Unknown conversation? Refetch outside the setter to avoid double-firing
      // refresh() when several messages arrive back-to-back for the same new conv.
      if (!isKnown && !unknownConvFetchInFlight) {
        unknownConvFetchInFlight = refresh().finally(() => {
          unknownConvFetchInFlight = null;
        });
      }
    };

    const onCreated = () => {
      refresh();
    };

    socket.on('message:new', onNew);
    socket.on('conversation:created', onCreated);
    return () => {
      socket.off('message:new', onNew);
      socket.off('conversation:created', onCreated);
    };
  }, [socket, user, refresh]);

  return { items, loading, error, refresh };
}
