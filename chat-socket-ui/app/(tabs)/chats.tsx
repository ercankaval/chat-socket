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
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useConversations, type ConversationListItem } from '@/hooks/useConversations';
import { colors } from '@/theme/colors';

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
  return d.toLocaleDateString();
}

function ChatRow({ item }: { item: ConversationListItem }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(`/chat/${item.id}`)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgAlt }]}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.title.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.rowMain}>
        <View style={styles.rowTop}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.time}>{formatTime(item.lastMessage?.createdAt)}</Text>
        </View>
        <View style={styles.rowBottom}>
          <Text style={styles.preview} numberOfLines={1}>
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

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  if (loading && items.length === 0) {
    return (
      <View style={styles.empty}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlashList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatRow item={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyText}>Tap + below to start a new chat.</Text>
          </View>
        }
      />

      <View style={styles.fabGroup}>
        <Link href="/new-group" asChild>
          <Pressable style={[styles.fab, styles.fabSecondary]}>
            <Ionicons name="people" size={22} color={colors.primary} />
          </Pressable>
        </Link>
        <Link href="/new-chat" asChild>
          <Pressable style={styles.fab}>
            <Ionicons name="create" size={22} color={colors.primaryText} />
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 4 },
  emptyText: { color: colors.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', padding: 14, alignItems: 'center' },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: '600', color: colors.text },
  rowMain: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  rowBottom: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1 },
  time: { fontSize: 12, color: colors.textMuted, marginLeft: 8 },
  preview: { fontSize: 14, color: colors.textMuted, flex: 1 },
  previewUnread: { color: colors.text, fontWeight: '600' },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 74 },
  fabGroup: { position: 'absolute', right: 20, bottom: 20, gap: 12 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  fabSecondary: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
