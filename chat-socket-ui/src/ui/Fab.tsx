import { Pressable, StyleSheet, View, Platform } from 'react-native';
import type { ReactNode } from 'react';
import { useThemeTokens } from '@/theme/useThemeTokens';

type Props = {
  onPress: () => void;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
};

export function Fab({ onPress, children, variant = 'primary' }: Props) {
  const t = useThemeTokens();
  const bg = variant === 'primary' ? t.accent : t.surface;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: t.separator,
          transform: [{ scale: pressed ? 0.94 : 1 }],
          shadowColor: '#000',
        },
      ]}
    >
      <View>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
});
