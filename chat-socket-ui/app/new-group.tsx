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
import { colors } from '@/theme/colors';

export default function NewGroupScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [groupName, setGroupName] = useState('');
  const [query, setQuery] = useState('');
  const [profiles, setProfiles] = useState<UserSummary[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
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
      } catch {
        // swallow — empty list is fine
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

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const create = async () => {
    if (!groupName.trim()) {
      Alert.alert('Missing name', 'Group needs a name.');
      return;
    }
    if (selected.size === 0) {
      Alert.alert('No members', 'Select at least one member.');
      return;
    }
    setCreating(true);
    try {
      const conv = await convoApi.createGroup(groupName.trim(), Array.from(selected));
      router.replace(`/chat/${conv.id}`);
    } catch (e) {
      Alert.alert('Could not create group', (e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="Group name"
        value={groupName}
        onChangeText={setGroupName}
        placeholderTextColor={colors.textMuted}
      />
      <TextInput
        style={[styles.input, { marginTop: 0 }]}
        placeholder="Search members…"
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
          renderItem={({ item }) => {
            const isSelected = selected.has(item.id);
            return (
              <Pressable
                onPress={() => toggle(item.id)}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bgAlt }]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {item.displayName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.name}>{item.displayName}</Text>
                {isSelected ? (
                  <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                ) : (
                  <View style={styles.checkEmpty} />
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyText}>No users found</Text>
            </View>
          }
        />
      )}

      <Pressable
        style={[styles.button, (creating || selected.size === 0 || !groupName.trim()) && styles.buttonDisabled]}
        onPress={create}
        disabled={creating || selected.size === 0 || !groupName.trim()}
      >
        <Text style={styles.buttonText}>
          {creating ? 'Creating…' : `Create group (${selected.size})`}
        </Text>
      </Pressable>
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
  name: { fontSize: 16, color: colors.text, flex: 1, fontWeight: '500' },
  checkEmpty: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
  button: {
    margin: 16,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
});
