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
import { useAuth } from '@/contexts/AuthContext';
import { users as usersApi } from '@/lib/api';
import { colors } from '@/theme/colors';

export default function ProfileScreen() {
  const { user, signOut, refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [original, setOriginal] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.displayName);
    setOriginal(user.displayName);
    setLoading(false);
  }, [user]);

  const save = async () => {
    if (!user || !displayName.trim()) return;
    setSaving(true);
    try {
      await usersApi.updateMe(displayName.trim());
      setOriginal(displayName.trim());
      await refreshUser();
      Alert.alert('Saved', 'Display name updated.');
    } catch (e) {
      Alert.alert('Update failed', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  const dirty = displayName.trim() !== original && displayName.trim().length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(displayName || user?.email || '?').charAt(0).toUpperCase()}
        </Text>
      </View>

      <Text style={styles.label}>Display name</Text>
      <TextInput
        style={styles.input}
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="words"
        placeholderTextColor={colors.textMuted}
      />

      <Text style={styles.label}>Email</Text>
      <Text style={styles.readonly}>{user?.email}</Text>

      <Pressable
        style={[styles.button, (!dirty || saving) && styles.buttonDisabled]}
        disabled={!dirty || saving}
        onPress={save}
      >
        <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save changes'}</Text>
      </Pressable>

      <Pressable style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.bgAlt,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: colors.text },
  label: { fontSize: 13, color: colors.textMuted, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  readonly: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.textMuted,
    backgroundColor: colors.bgAlt,
    borderRadius: 10,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  signOut: {
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  signOutText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});
