import { View, Text, StyleSheet } from 'react-native';
import { useAvatarColor } from '@/theme/useThemeTokens';

type Props = {
  name: string;
  size?: number;
};

export function Avatar({ name, size = 44 }: Props) {
  const { bg, fg } = useAvatarColor(name || '?');
  const letter = (name || '?').charAt(0).toUpperCase();
  return (
    <View
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.letter, { color: fg, fontSize: size * 0.42 }]}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontWeight: '600' },
});
