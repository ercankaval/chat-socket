import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { conversations as convoApi, users as usersApi } from '@/lib/api';
import type { UserSummary } from '@/lib/types';
import { useThemeTokens } from '@/theme/useThemeTokens';
import { Avatar } from '@/ui/Avatar';

export default function NewChatScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const t = useThemeTokens();
  const [query, setQuery] = useState('');
  const [profiles, setProfiles] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      try {
        const data = await usersApi.list(query.trim() || undefined);
        if (!cancelled) setProfiles(data);
      } catch (e) {
        if (!cancelled) Alert.alert('Failed to load users', (e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const tt = setTimeout(run, 200);
    return () => {
      cancelled = true;
      clearTimeout(tt);
    };
  }, [query, user]);

  const startChat = async (otherId: string) => {
    if (creating) return;
    setCreating(true);
    try {
      const conv = await convoApi.createDirect(otherId);
      router.replace(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Could not start chat', (e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <View style={[styles.searchWrap, { backgroundColor: t.inputBg }]}>
        <Ionicons name="search" size={18} color={t.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: t.textPrimary }]}
          placeholder="Search by name"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          placeholderTextColor={t.textMuted}
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={t.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlashList
          data={profiles}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: t.separator }]} />
          )}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => startChat(item.id)}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: pressed ? t.surfaceAlt : 'transparent' },
              ]}
            >
              <Avatar name={item.displayName} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: t.textPrimary }]} numberOfLines={1}>
                  {item.displayName}
                </Text>
                <Text style={[styles.email, { color: t.textMuted }]} numberOfLines={1}>
                  {item.email}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={[styles.emptyText, { color: t.textMuted }]}>No users found</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  name: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  email: { fontSize: 13, marginTop: 2 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 72 },
});
