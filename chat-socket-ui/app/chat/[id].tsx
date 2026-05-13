import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useMessages } from '@/hooks/useMessages';
import { users as usersApi } from '@/lib/api';
import type { Message, UserSummary } from '@/lib/types';
import { colors } from '@/theme/colors';

type HeaderInfo = {
  title: string;
  subtitle: string | null;
  isGroup: boolean;
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { messages, loading, send } = useMessages(id);
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [header, setHeader] = useState<HeaderInfo | null>(null);
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});
  const listRef = useRef<FlashListRef<Message>>(null);

  // Load all users once and derive the chat title from membership.
  useEffect(() => {
    if (!user || !id) return;
    usersApi.list().then((all) => {
      const byId = new Map<string, UserSummary>(all.map((u) => [u.id, u]));
      byId.set(user.id, user);
      setSenderNames(Object.fromEntries(all.map((u) => [u.id, u.displayName])));

      // The chat list already knows the conversation; here we just derive title
      // from the messages we have. For a fresh open we'll fetch the conv too.
      // Simplest: if any non-me sender, pretend it's that person for the title
      // (works for DMs). For groups we fall back to a generic label until we
      // fetch the conversation row separately — left as a follow-up.
      setHeader({ title: 'Chat', subtitle: null, isGroup: false });
      // We refine the title after the first message arrives below.
    });
  }, [id, user]);

  // Refine the header once we have at least one message: pick "the other person"
  // for direct chats, fall back to group label otherwise.
  useEffect(() => {
    if (!user || messages.length === 0) return;
    const otherIds = Array.from(
      new Set(messages.map((m) => m.senderId).filter((sid) => sid !== user.id)),
    );
    if (otherIds.length === 1 && senderNames[otherIds[0]]) {
      setHeader({ title: senderNames[otherIds[0]], subtitle: null, isGroup: false });
    } else if (otherIds.length > 1) {
      setHeader({
        title: 'Group',
        subtitle: `${otherIds.length + 1} members`,
        isGroup: true,
      });
    }
  }, [messages, user, senderNames]);

  // Auto-scroll on new messages.
  useEffect(() => {
    if (messages.length === 0) return;
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, [messages.length]);

  const onSend = async () => {
    if (!draft.trim() || sending) return;
    const content = draft.trim();
    setDraft('');
    setSending(true);
    const ack = await send(content).catch((e) => ({ error: (e as Error).message }));
    setSending(false);
    if (ack && typeof ack === 'object' && 'error' in ack) {
      setDraft(content);
      console.warn('send failed', (ack as { error: string }).error);
    }
  };

  const isGroup = useMemo(() => header?.isGroup ?? false, [header]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{ title: header?.title ?? 'Chat', headerBackTitle: 'Back' }}
      />

      {loading && messages.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlashList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => {
            const mine = item.senderId === user?.id;
            const prev = index > 0 ? messages[index - 1] : null;
            const showSender = isGroup && !mine && (!prev || prev.senderId !== item.senderId);
            return (
              <View style={[styles.bubbleRow, mine ? styles.rowMine : styles.rowOther]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                  {showSender ? (
                    <Text style={styles.senderName}>{senderNames[item.senderId] ?? '…'}</Text>
                  ) : null}
                  <Text style={mine ? styles.bubbleTextMine : styles.bubbleTextOther}>
                    {item.content}
                  </Text>
                  <Text style={[styles.time, mine ? styles.timeMine : styles.timeOther]}>
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View
          style={[
            styles.composer,
            // Leave room for iOS home indicator / Android gesture area.
            // When the keyboard is up KeyboardAvoidingView lifts the whole
            // view, so the inset only matters when it's down — that's exactly
            // when we want it.
            { paddingBottom: 10 + insets.bottom },
          ]}
        >
          <TextInput
            style={styles.input}
            placeholder="Type a message…"
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholderTextColor={colors.textMuted}
          />
          <Pressable
            onPress={onSend}
            disabled={sending || !draft.trim()}
            style={[styles.sendButton, (sending || !draft.trim()) && styles.sendDisabled]}
          >
            <Ionicons name="send" size={20} color={colors.primaryText} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 12 },
  bubbleRow: { marginVertical: 3, flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  bubbleMine: { backgroundColor: colors.bubbleMine, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.bubbleOther, borderBottomLeftRadius: 4 },
  bubbleTextMine: { color: colors.bubbleMineText, fontSize: 15, lineHeight: 20 },
  bubbleTextOther: { color: colors.bubbleOtherText, fontSize: 15, lineHeight: 20 },
  senderName: { fontSize: 12, fontWeight: '600', color: colors.primary, marginBottom: 2 },
  time: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  timeMine: { color: '#DBEAFE' },
  timeOther: { color: colors.textMuted },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 16,
    lineHeight: 20,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.5 },
});
