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
import { useAuth } from '@/contexts/AuthContext';
import { conversations as convoApi, users as usersApi } from '@/lib/api';
import type { UserSummary } from '@/lib/types';
import { colors } from '@/theme/colors';

export default function NewChatScreen() {
  const { user } = useAuth();
  const router = useRouter();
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

    const t = setTimeout(run, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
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
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Search by name…"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        placeholderTextColor={colors.textMuted}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlashList
          data={profiles}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => startChat(item.id)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgAlt }]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.displayName.charAt(0).toUpperCase()}</Text>
              </View>
              <Text style={styles.name}>{item.displayName}</Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No users found</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  input: {
    margin: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyText: { color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontWeight: '600', color: colors.text },
  name: { fontSize: 16, color: colors.text, fontWeight: '500' },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
});
