import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/theme/useThemeTokens';
import { AppButton } from '@/ui/AppButton';
import { AppInput } from '@/ui/AppInput';

export default function SignupScreen() {
  const { signUp } = useAuth();
  const t = useThemeTokens();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    if (!displayName.trim() || !email || !password) {
      Alert.alert('Missing fields', 'All fields are required.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak password', 'Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const { error } = await signUp(email.trim(), password, displayName.trim());
    setSubmitting(false);
    if (error) {
      Alert.alert('Sign up failed', error.message);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.logoWrap, { backgroundColor: t.accent }]}>
            <Ionicons name="person-add" size={32} color={t.accentText} />
          </View>
          <Text style={[styles.title, { color: t.textPrimary }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: t.textMuted }]}>
            Start chatting in seconds.
          </Text>

          <View style={styles.form}>
            <AppInput
              label="Display name"
              placeholder="Your name"
              autoCapitalize="words"
              value={displayName}
              onChangeText={setDisplayName}
            />
            <AppInput
              label="Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <View>
              <AppInput
                label="Password"
                hint="At least 6 characters"
                placeholder="••••••••"
                secureTextEntry={!showPwd}
                autoComplete="password-new"
                value={password}
                onChangeText={setPassword}
              />
              <Pressable
                onPress={() => setShowPwd((s) => !s)}
                style={styles.eye}
                hitSlop={10}
              >
                <Ionicons
                  name={showPwd ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={t.textMuted}
                />
              </Pressable>
            </View>
          </View>

          <View style={{ marginTop: 24 }}>
            <AppButton
              title={submitting ? 'Creating…' : 'Create account'}
              onPress={onSubmit}
              loading={submitting}
            />
          </View>

          <View style={styles.footer}>
            <Text style={{ color: t.textMuted }}>Already have an account? </Text>
            <Link href="/(auth)/login" style={{ color: t.accent, fontWeight: '600' }}>
              Sign in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 6, marginBottom: 28 },
  form: { gap: 16 },
  eye: { position: 'absolute', right: 14, top: 36, padding: 4 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
});
