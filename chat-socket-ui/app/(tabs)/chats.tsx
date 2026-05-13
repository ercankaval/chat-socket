import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useConversations, type ConversationListItem } from '@/hooks/useConversations';
import { useThemeTokens } from '@/theme/useThemeTokens';
import { Avatar } from '@/ui/Avatar';
import { Fab } from '@/ui/Fab';

function formatTime(epoch: number | undefined): string {
  if (!epoch) return '';
  const d = new Date(epoch);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return 'Yesterday';
  }
  return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

function ChatRow({ item }: { item: ConversationListItem }) {
  const router = useRouter();
  const t = useThemeTokens();
  const isGroup = item.type === 'GROUP';

  return (
    <Pressable
      onPress={() => router.push(`/chat/${item.id}`)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? t.surfaceAlt : 'transparent' },
      ]}
    >
      <Avatar name={item.title} size={52} />
      <View style={styles.rowMain}>
        <View style={styles.rowTop}>
          <View style={styles.titleWrap}>
            <Text style={[styles.title, { color: t.textPrimary }]} numberOfLines={1}>
              {item.title}
            </Text>
            {isGroup ? (
              <Ionicons
                name="people"
                size={13}
                color={t.textMuted}
                style={{ marginLeft: 6 }}
              />
            ) : null}
          </View>
          <Text style={[styles.time, { color: t.textMuted }]}>
            {formatTime(item.lastMessage?.createdAt)}
          </Text>
        </View>
        <View style={styles.rowBottom}>
          <Text style={[styles.preview, { color: t.textMuted }]} numberOfLines={1}>
            {item.lastMessage?.content ?? 'No messages yet'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const { items, loading, refresh } = useConversations();
  const [refreshing, setRefreshing] = useState(false);
  const t = useThemeTokens();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  if (loading && items.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: t.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <View
        style={[
          styles.header,
          { borderBottomColor: t.separator, paddingTop: insets.top + 8 },
        ]}
      >
        <Text style={[styles.headerTitle, { color: t.textPrimary }]}>Chats</Text>
      </View>

      <FlashList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatRow item={item} />}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: t.separator }]} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={t.textMuted}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: t.surfaceAlt },
              ]}
            >
              <Ionicons name="chatbubbles-outline" size={32} color={t.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: t.textPrimary }]}>
              No conversations yet
            </Text>
            <Text style={[styles.emptyText, { color: t.textMuted }]}>
              Tap the button below to start a new chat or group.
            </Text>
          </View>
        }
      />

      <View style={[styles.fabGroup, { bottom: 20 + insets.bottom }]}>
        <Fab variant="secondary" onPress={() => router.push('/new-group')}>
          <Ionicons name="people" size={22} color={t.accent} />
        </Fab>
        <Fab onPress={() => router.push('/new-chat')}>
          <Ionicons name="create" size={22} color={t.accentText} />
        </Fab>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginBottom: 6 },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
  },
  rowMain: { flex: 1 },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  titleWrap: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  rowBottom: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  time: { fontSize: 13 },
  preview: { fontSize: 14, flex: 1, letterSpacing: -0.1 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 80 },
  fabGroup: { position: 'absolute', right: 20, gap: 12, alignItems: 'flex-end' },
});
