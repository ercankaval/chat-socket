import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { users as usersApi } from '@/lib/api';
import { useThemeTokens } from '@/theme/useThemeTokens';
import { Avatar } from '@/ui/Avatar';
import { AppButton } from '@/ui/AppButton';
import { AppInput } from '@/ui/AppInput';

export default function ProfileScreen() {
  const { user, signOut, refreshUser } = useAuth();
  const t = useThemeTokens();
  const insets = useSafeAreaInsets();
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

  const confirmSignOut = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: t.background }]}>
        <ActivityIndicator />
      </View>
    );
  }

  const dirty = displayName.trim() !== original && displayName.trim().length > 0;

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <View
        style={[
          styles.header,
          { borderBottomColor: t.separator, paddingTop: insets.top + 8 },
        ]}
      >
        <Text style={[styles.headerTitle, { color: t.textPrimary }]}>Profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.avatarWrap}>
          <Avatar name={displayName || user?.email || '?'} size={96} />
          <Text style={[styles.nameLg, { color: t.textPrimary }]} numberOfLines={1}>
            {displayName || user?.displayName}
          </Text>
          <Text style={[styles.emailSm, { color: t.textMuted }]} numberOfLines={1}>
            {user?.email}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: t.surfaceAlt }]}>
          <View style={{ marginBottom: 14 }}>
            <AppInput
              label="Display name"
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              variant="outline"
              style={{ backgroundColor: t.background }}
            />
          </View>
          <View>
            <Text style={[styles.fieldLabel, { color: t.textSecondary }]}>Email</Text>
            <View
              style={[
                styles.readonly,
                { backgroundColor: t.background, borderColor: t.separator },
              ]}
            >
              <Text style={[styles.readonlyText, { color: t.textMuted }]}>{user?.email}</Text>
            </View>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <AppButton
            title={saving ? 'Saving…' : 'Save changes'}
            onPress={save}
            disabled={!dirty}
            loading={saving}
            variant="primary"
          />
          <AppButton title="Sign out" onPress={confirmSignOut} variant="danger" />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  content: { padding: 20, gap: 20 },
  avatarWrap: { alignItems: 'center', paddingVertical: 12, gap: 8 },
  nameLg: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginTop: 12 },
  emailSm: { fontSize: 14 },
  card: {
    borderRadius: 14,
    padding: 16,
  },
  fieldLabel: { fontSize: 13, fontWeight: '500', marginBottom: 6, letterSpacing: -0.1 },
  readonly: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readonlyText: { fontSize: 16 },
});
