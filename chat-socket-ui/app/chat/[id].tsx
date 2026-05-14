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
import { log } from '@/lib/logger';
import type { Message, UserSummary } from '@/lib/types';
import { useAvatarColor, useThemeTokens } from '@/theme/useThemeTokens';

type HeaderInfo = {
  title: string;
  subtitle: string | null;
  isGroup: boolean;
};

const SAME_GROUP_WINDOW_MS = 60 * 1000;

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { messages, loading, send } = useMessages(id);
  const insets = useSafeAreaInsets();
  const t = useThemeTokens();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [header, setHeader] = useState<HeaderInfo | null>(null);
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});
  const listRef = useRef<FlashListRef<Message>>(null);

  useEffect(() => {
    if (!user || !id) return;
    usersApi.list().then((all) => {
      const byId = new Map<string, UserSummary>(all.map((u) => [u.id, u]));
      byId.set(user.id, user);
      setSenderNames(Object.fromEntries(all.map((u) => [u.id, u.displayName])));
      setHeader({ title: 'Chat', subtitle: null, isGroup: false });
    });
  }, [id, user]);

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
      log.warn('chat', 'send failed', { error: (ack as { error: string }).error });
    }
  };

  const isGroup = useMemo(() => header?.isGroup ?? false, [header]);
  const canSend = draft.trim().length > 0 && !sending;

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <Stack.Screen
        options={{
          headerBackTitle: 'Back',
          headerTitle: () => <ChatTitle header={header} tokens={t} />,
        }}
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
            const next = index < messages.length - 1 ? messages[index + 1] : null;

            const sameAsPrev =
              !!prev &&
              prev.senderId === item.senderId &&
              item.createdAt - prev.createdAt < SAME_GROUP_WINDOW_MS;
            const sameAsNext =
              !!next &&
              next.senderId === item.senderId &&
              next.createdAt - item.createdAt < SAME_GROUP_WINDOW_MS;

            const showSender = isGroup && !mine && !sameAsPrev;
            const showTime = !sameAsNext;

            const radius = 18;
            const tightRadius = 6;
            const bubbleRadii = mine
              ? {
                  borderTopLeftRadius: radius,
                  borderTopRightRadius: sameAsPrev ? tightRadius : radius,
                  borderBottomLeftRadius: radius,
                  borderBottomRightRadius: sameAsNext ? tightRadius : radius,
                }
              : {
                  borderTopLeftRadius: sameAsPrev ? tightRadius : radius,
                  borderTopRightRadius: radius,
                  borderBottomLeftRadius: sameAsNext ? tightRadius : radius,
                  borderBottomRightRadius: radius,
                };

            return (
              <View
                style={[
                  styles.bubbleRow,
                  mine ? styles.rowMine : styles.rowOther,
                  { marginTop: sameAsPrev ? 2 : 8 },
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    bubbleRadii,
                    {
                      backgroundColor: mine ? t.bubbleMine : t.bubbleOther,
                    },
                  ]}
                >
                  {showSender ? (
                    <SenderLabel name={senderNames[item.senderId] ?? '…'} seed={item.senderId} />
                  ) : null}
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: mine ? t.bubbleMineText : t.bubbleOtherText },
                    ]}
                  >
                    {item.content}
                  </Text>
                  {showTime ? (
                    <Text
                      style={[
                        styles.time,
                        { color: mine ? t.bubbleTimeMine : t.bubbleTimeOther },
                      ]}
                    >
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  ) : null}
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
            {
              backgroundColor: t.background,
              borderTopColor: t.separator,
              paddingBottom: 10 + insets.bottom,
            },
          ]}
        >
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: t.inputBg,
                color: t.textPrimary,
                borderColor: t.separator,
              },
            ]}
            placeholder="Type a message…"
            value={draft}
            onChangeText={setDraft}
            multiline
            placeholderTextColor={t.textMuted}
          />
          <Pressable
            onPress={onSend}
            disabled={!canSend}
            style={({ pressed }) => [
              styles.sendButton,
              {
                backgroundColor: canSend ? t.accent : t.surfaceAlt,
                transform: [{ scale: pressed && canSend ? 0.9 : 1 }],
              },
            ]}
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={canSend ? t.accentText : t.textMuted}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ChatTitle({ header, tokens }: { header: HeaderInfo | null; tokens: ReturnType<typeof useThemeTokens> }) {
  if (!header) return null;
  return (
    <View style={{ alignItems: 'center' }}>
      <Text
        style={{ fontSize: 16, fontWeight: '600', color: tokens.textPrimary, letterSpacing: -0.2 }}
        numberOfLines={1}
      >
        {header.title}
      </Text>
      {header.subtitle ? (
        <Text style={{ fontSize: 12, color: tokens.textMuted, marginTop: 1 }}>
          {header.subtitle}
        </Text>
      ) : null}
    </View>
  );
}

function SenderLabel({ name, seed }: { name: string; seed: string }) {
  const c = useAvatarColor(seed);
  return (
    <Text style={[styles.senderName, { color: c.fg }]}>{name}</Text>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 12, paddingBottom: 4 },
  bubbleRow: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  bubbleText: { fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  senderName: { fontSize: 12, fontWeight: '700', marginBottom: 2, letterSpacing: -0.1 },
  time: { fontSize: 10.5, marginTop: 3, alignSelf: 'flex-end' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 140,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    lineHeight: 20,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
});
