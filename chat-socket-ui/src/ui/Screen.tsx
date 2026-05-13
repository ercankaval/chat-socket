import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle, StyleProp } from 'react-native';
import { useThemeTokens } from '@/theme/useThemeTokens';

type Props = {
  children: ReactNode;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Screen({ children, padded, style }: Props) {
  const t = useThemeTokens();
  return (
    <View
      style={[
        styles.base,
        { backgroundColor: t.background },
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1 },
  padded: { padding: 20 },
});
