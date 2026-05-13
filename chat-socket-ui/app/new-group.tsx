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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { conversations as convoApi, users as usersApi } from '@/lib/api';
import type { UserSummary } from '@/lib/types';
import { useThemeTokens } from '@/theme/useThemeTokens';
import { Avatar } from '@/ui/Avatar';
import { AppButton } from '@/ui/AppButton';
import { AppInput } from '@/ui/AppInput';

export default function NewGroupScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const t = useThemeTokens();
  const insets = useSafeAreaInsets();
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
        // empty list is fine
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
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <View style={styles.topSection}>
        <AppInput
          label="Group name"
          placeholder="e.g. Weekend hike"
          value={groupName}
          onChangeText={setGroupName}
          variant="outline"
        />
        <View style={{ height: 12 }} />
        <View style={[styles.searchWrap, { backgroundColor: t.inputBg }]}>
          <Ionicons name="search" size={18} color={t.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: t.textPrimary }]}
            placeholder="Search members"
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
          renderItem={({ item }) => {
            const isSelected = selected.has(item.id);
            return (
              <Pressable
                onPress={() => toggle(item.id)}
                style={({ pressed }) => [
                  styles.row,
                  { backgroundColor: pressed ? t.surfaceAlt : 'transparent' },
                ]}
              >
                <Avatar name={item.displayName} size={44} />
                <Text style={[styles.name, { color: t.textPrimary }]} numberOfLines={1}>
                  {item.displayName}
                </Text>
                {isSelected ? (
                  <View style={[styles.checkOn, { backgroundColor: t.accent }]}>
                    <Ionicons name="checkmark" size={16} color={t.accentText} />
                  </View>
                ) : (
                  <View style={[styles.checkOff, { borderColor: t.separator }]} />
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={{ color: t.textMuted }}>No users found</Text>
            </View>
          }
        />
      )}

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: t.background,
            borderTopColor: t.separator,
            paddingBottom: 12 + insets.bottom,
          },
        ]}
      >
        <AppButton
          title={creating ? 'Creating…' : `Create group${selected.size > 0 ? ` (${selected.size})` : ''}`}
          onPress={create}
          disabled={!groupName.trim() || selected.size === 0}
          loading={creating}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topSection: { padding: 16 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  name: { flex: 1, fontSize: 16, fontWeight: '500', letterSpacing: -0.2 },
  checkOn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOff: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 72 },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
