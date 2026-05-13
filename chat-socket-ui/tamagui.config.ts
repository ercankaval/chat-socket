import { createTamagui, createTokens, createFont } from 'tamagui';
import { shorthands } from '@tamagui/shorthands/v5';
import { createAnimations } from '@tamagui/animations-react-native';

const animations = createAnimations({
  fast: { type: 'spring', damping: 22, stiffness: 220 },
  medium: { type: 'spring', damping: 18, stiffness: 150 },
  slow: { type: 'spring', damping: 16, stiffness: 80 },
  bouncy: { type: 'spring', damping: 9, stiffness: 150 },
  '100ms': { type: 'timing', duration: 100 },
  '200ms': { type: 'timing', duration: 200 },
});

const systemFont = createFont({
  family: 'System',
  size: {
    1: 11,
    2: 12,
    3: 13,
    4: 15,
    5: 17,
    6: 20,
    7: 22,
    8: 28,
    9: 34,
    true: 15,
  },
  lineHeight: {
    1: 14,
    2: 16,
    3: 18,
    4: 20,
    5: 22,
    6: 26,
    7: 28,
    8: 34,
    9: 40,
    true: 20,
  },
  weight: {
    1: '400',
    2: '500',
    3: '600',
    4: '700',
    true: '400',
  },
  letterSpacing: {
    1: 0,
    2: -0.1,
    3: -0.2,
    4: -0.3,
    true: 0,
  },
});

const tokens = createTokens({
  color: {
    // iOS system colors — light
    blue: '#007AFF',
    blueLight: '#5AC8FA',
    blueDark: '#0A84FF',
    green: '#34C759',
    red: '#FF3B30',
    redDark: '#FF453A',
    orange: '#FF9500',
    yellow: '#FFCC00',
    purple: '#AF52DE',
    pink: '#FF2D55',
    teal: '#5AC8FA',
    indigo: '#5856D6',

    // Neutrals — light
    white: '#FFFFFF',
    black: '#000000',
    gray1: '#F2F2F7', // iOS systemGroupedBackground
    gray2: '#E5E5EA',
    gray3: '#D1D1D6',
    gray4: '#C7C7CC',
    gray5: '#AEAEB2',
    gray6: '#8E8E93', // iOS systemGray
    gray7: '#636366',
    gray8: '#48484A',
    gray9: '#1C1C1E',

    // Neutrals — dark
    darkBg: '#000000',
    darkSurface: '#1C1C1E',
    darkSurfaceElevated: '#2C2C2E',
    darkBorder: '#38383A',
  },
  space: {
    0: 0,
    0.5: 2,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    7: 32,
    8: 40,
    9: 48,
    10: 64,
    true: 16,
  },
  size: {
    0: 0,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    7: 32,
    8: 40,
    9: 48,
    10: 64,
    11: 80,
    true: 16,
  },
  radius: {
    0: 0,
    1: 4,
    2: 8,
    3: 10,
    4: 12,
    5: 16,
    6: 20,
    7: 24,
    8: 9999,
    true: 12,
  },
  zIndex: {
    0: 0,
    1: 100,
    2: 200,
    3: 300,
    4: 400,
    5: 500,
    true: 0,
  },
});

const lightTheme = {
  background: tokens.color.white,
  backgroundHover: tokens.color.gray1,
  backgroundPress: tokens.color.gray2,
  backgroundFocus: tokens.color.gray1,
  backgroundStrong: tokens.color.gray1,
  backgroundTransparent: 'rgba(255,255,255,0)',
  color: tokens.color.black,
  colorHover: tokens.color.gray9,
  colorPress: tokens.color.gray8,
  colorFocus: tokens.color.gray9,
  colorTransparent: 'rgba(0,0,0,0)',
  borderColor: tokens.color.gray2,
  borderColorHover: tokens.color.gray3,
  borderColorPress: tokens.color.gray3,
  borderColorFocus: tokens.color.blue,
  placeholderColor: tokens.color.gray6,
  outlineColor: tokens.color.blue,
  shadowColor: 'rgba(0,0,0,0.08)',
  shadowColorHover: 'rgba(0,0,0,0.12)',

  // Semantic
  textPrimary: tokens.color.black,
  textSecondary: tokens.color.gray7,
  textMuted: tokens.color.gray6,
  surface: tokens.color.white,
  surfaceAlt: tokens.color.gray1,
  separator: tokens.color.gray2,
  accent: tokens.color.blue,
  accentText: tokens.color.white,
  danger: tokens.color.red,
  bubbleMine: tokens.color.blue,
  bubbleMineText: tokens.color.white,
  bubbleOther: tokens.color.gray1,
  bubbleOtherText: tokens.color.black,
  bubbleTimeMine: 'rgba(255,255,255,0.75)',
  bubbleTimeOther: tokens.color.gray6,
};

const darkTheme = {
  background: tokens.color.darkBg,
  backgroundHover: tokens.color.darkSurface,
  backgroundPress: tokens.color.darkSurfaceElevated,
  backgroundFocus: tokens.color.darkSurface,
  backgroundStrong: tokens.color.darkSurface,
  backgroundTransparent: 'rgba(0,0,0,0)',
  color: tokens.color.white,
  colorHover: tokens.color.gray2,
  colorPress: tokens.color.gray3,
  colorFocus: tokens.color.white,
  colorTransparent: 'rgba(255,255,255,0)',
  borderColor: tokens.color.darkBorder,
  borderColorHover: tokens.color.gray8,
  borderColorPress: tokens.color.gray8,
  borderColorFocus: tokens.color.blueDark,
  placeholderColor: tokens.color.gray6,
  outlineColor: tokens.color.blueDark,
  shadowColor: 'rgba(0,0,0,0.45)',
  shadowColorHover: 'rgba(0,0,0,0.6)',

  textPrimary: tokens.color.white,
  textSecondary: tokens.color.gray4,
  textMuted: tokens.color.gray6,
  surface: tokens.color.darkSurface,
  surfaceAlt: tokens.color.darkSurfaceElevated,
  separator: tokens.color.darkBorder,
  accent: tokens.color.blueDark,
  accentText: tokens.color.white,
  danger: tokens.color.redDark,
  bubbleMine: tokens.color.blueDark,
  bubbleMineText: tokens.color.white,
  bubbleOther: tokens.color.darkSurfaceElevated,
  bubbleOtherText: tokens.color.white,
  bubbleTimeMine: 'rgba(255,255,255,0.7)',
  bubbleTimeOther: tokens.color.gray5,
};

export const tamaguiConfig = createTamagui({
  animations,
  defaultTheme: 'light',
  shouldAddPrefersColorThemes: true,
  themeClassNameOnRoot: true,
  shorthands,
  fonts: {
    heading: systemFont,
    body: systemFont,
  },
  tokens,
  themes: {
    light: lightTheme,
    dark: darkTheme,
  },
  media: {
    xs: { maxWidth: 660 },
    sm: { maxWidth: 800 },
    md: { maxWidth: 1020 },
    lg: { maxWidth: 1280 },
    xl: { maxWidth: 1420 },
    short: { maxHeight: 820 },
    tall: { minHeight: 820 },
  },
});

export type AppConfig = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends AppConfig {}
}

export default tamaguiConfig;
