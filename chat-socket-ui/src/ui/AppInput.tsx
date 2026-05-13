import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useThemeTokens } from '@/theme/useThemeTokens';

type Props = TextInputProps & {
  label?: string;
  hint?: string;
  variant?: 'filled' | 'outline';
};

export function AppInput({
  label,
  hint,
  variant = 'outline',
  style,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const t = useThemeTokens();
  const [focused, setFocused] = useState(false);

  const base = {
    backgroundColor: variant === 'filled' ? t.inputBg : t.background,
    borderColor: focused ? t.accent : t.separator,
    color: t.textPrimary,
  };

  return (
    <View>
      {label ? <Text style={[styles.label, { color: t.textSecondary }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={t.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, base, style]}
        {...rest}
      />
      {hint ? <Text style={[styles.hint, { color: t.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '500', marginBottom: 6, letterSpacing: -0.1 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  hint: { marginTop: 6, fontSize: 12 },
});
