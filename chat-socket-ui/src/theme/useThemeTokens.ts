import { useColorScheme } from 'react-native';

// Resolved color values mirrored from tamagui.config so plain RN APIs
// (Stack screenOptions, StyleSheet, StatusBar) can read them too.
const light = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F2F7',
  separator: '#E5E5EA',
  textPrimary: '#000000',
  textSecondary: '#636366',
  textMuted: '#8E8E93',
  accent: '#007AFF',
  accentText: '#FFFFFF',
  danger: '#FF3B30',
  bubbleMine: '#007AFF',
  bubbleMineText: '#FFFFFF',
  bubbleOther: '#E9E9EB',
  bubbleOtherText: '#000000',
  bubbleTimeMine: 'rgba(255,255,255,0.75)',
  bubbleTimeOther: '#8E8E93',
  inputBg: '#F2F2F7',
  shadow: 'rgba(0,0,0,0.12)',
};

const dark = {
  background: '#000000',
  surface: '#1C1C1E',
  surfaceAlt: '#2C2C2E',
  separator: '#38383A',
  textPrimary: '#FFFFFF',
  textSecondary: '#C7C7CC',
  textMuted: '#8E8E93',
  accent: '#0A84FF',
  accentText: '#FFFFFF',
  danger: '#FF453A',
  bubbleMine: '#0A84FF',
  bubbleMineText: '#FFFFFF',
  bubbleOther: '#2C2C2E',
  bubbleOtherText: '#FFFFFF',
  bubbleTimeMine: 'rgba(255,255,255,0.7)',
  bubbleTimeOther: '#AEAEB2',
  inputBg: '#1C1C1E',
  shadow: 'rgba(0,0,0,0.45)',
};

export type ThemeTokens = typeof light;

export function useThemeTokens(): ThemeTokens {
  const scheme = useColorScheme();
  return scheme === 'dark' ? dark : light;
}

// Deterministic avatar palette — pick a hue per name so the chat list
// looks lively instead of a wall of grey circles.
const AVATAR_PALETTE_LIGHT = [
  { bg: '#FFE5E5', fg: '#C92A2A' }, // red
  { bg: '#FFF1E0', fg: '#B5651D' }, // orange
  { bg: '#FFF8DC', fg: '#8A6D00' }, // yellow
  { bg: '#E3F8E2', fg: '#1F7A30' }, // green
  { bg: '#DCEFFA', fg: '#0B5FA8' }, // blue
  { bg: '#E7E1FA', fg: '#5240B8' }, // indigo
  { bg: '#F6DEF1', fg: '#8E2A8A' }, // pink
  { bg: '#DFF6F4', fg: '#0A6E66' }, // teal
];

const AVATAR_PALETTE_DARK = [
  { bg: '#3A1F1F', fg: '#FF8A8A' },
  { bg: '#3A2A14', fg: '#FFB97A' },
  { bg: '#3A350F', fg: '#FFE066' },
  { bg: '#16321B', fg: '#7BD888' },
  { bg: '#0F2A40', fg: '#74B9FF' },
  { bg: '#23204A', fg: '#A99EFF' },
  { bg: '#3A1A35', fg: '#F296E1' },
  { bg: '#0F2B29', fg: '#73D6CB' },
];

export function useAvatarColor(seed: string) {
  const scheme = useColorScheme();
  const palette = scheme === 'dark' ? AVATAR_PALETTE_DARK : AVATAR_PALETTE_LIGHT;
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palette[h % palette.length];
}
