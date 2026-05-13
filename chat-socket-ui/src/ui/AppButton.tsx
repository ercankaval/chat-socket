import { Pressable, StyleSheet, Text, ActivityIndicator, View } from 'react-native';
import type { PressableProps } from 'react-native';
import { useThemeTokens } from '@/theme/useThemeTokens';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  size?: 'md' | 'lg';
};

export function AppButton({
  title,
  variant = 'primary',
  loading,
  disabled,
  size = 'lg',
  style,
  ...rest
}: Props) {
  const t = useThemeTokens();

  const palettes: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: t.accent, fg: t.accentText, border: t.accent },
    secondary: { bg: t.surfaceAlt, fg: t.textPrimary, border: t.separator },
    danger: { bg: 'transparent', fg: t.danger, border: t.danger },
    ghost: { bg: 'transparent', fg: t.accent, border: 'transparent' },
  };
  const p = palettes[variant];
  const isDisabled = !!disabled || !!loading;

  return (
    <Pressable
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        {
          backgroundColor: p.bg,
          borderColor: p.border,
          borderWidth: variant === 'secondary' || variant === 'danger' ? 1 : 0,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        typeof style === 'function' ? undefined : style,
      ]}
      {...rest}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator color={p.fg} style={{ marginRight: 8 }} /> : null}
        <Text style={[styles.text, { color: p.fg }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: { paddingVertical: 10, paddingHorizontal: 16 },
  lg: { paddingVertical: 14, paddingHorizontal: 18 },
  content: { flexDirection: 'row', alignItems: 'center' },
  text: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
});
