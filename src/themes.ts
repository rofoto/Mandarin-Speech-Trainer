export interface ThemeColors {
  bgPrimary: string;
  bgSurface: string;
  bgSurfaceHover: string;
  bgInput: string;
  bgOverlay: string;
  bgCard: string;
  bgCardShadow: string;
  bgProgress: string;
  bgSuccess: string;
  bgWarning: string;
  bgDanger: string;
  bgGradientStart: string;
  bgGradientEnd: string;
  borderSubtle: string;
  borderAccent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textAccent: string;
  textSuccess: string;
  textWarning: string;
  textDanger: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentPrimaryActive: string;
  accentSecondary: string;
  toneColors: string[];
  boxShadow: string;
  boxShadowCard: string;
  boxShadowMenu: string;
  micShadow: string;
  micBg: string;
  micBgActive: string;
  ratingAgain: string;
  ratingHard: string;
  ratingGood: string;
  ratingEasy: string;
  codeBg: string;
  codeText: string;
  linkColor: string;
}

export interface ThemeFonts {
  english: string;
  pinyin: string;
  mandarin: string;
  mono: string;
}

export interface ThemeSizes {
  cardFrontHanzi: number;
  cardFrontPinyin: number;
  cardBackHanzi: number;
  cardBackPinyin: number;
  cardBackExtra: number;
  toneLabel: number;
  resultScore: number;
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  sizes: ThemeSizes;
  isDark: boolean;
  isCustom: boolean;
}

export const DEFAULT_DARK_COLORS: ThemeColors = {
  bgPrimary: '#0f0f1a',
  bgSurface: '#1a1a2e',
  bgSurfaceHover: '#2a2a4a',
  bgInput: '#0f0f1a',
  bgOverlay: 'rgba(0,0,0,0.5)',
  bgCard: '#1e1e3a',
  bgCardShadow: 'rgba(0,0,0,0.4)',
  bgProgress: '#2a2a4a',
  bgSuccess: '#052e16',
  bgWarning: '#1a1a2e',
  bgDanger: '#2e0505',
  bgGradientStart: '#0f0f1a',
  bgGradientEnd: '#1a1a3e',
  borderSubtle: '#2a2a4a',
  borderAccent: '#4f46e5',
  textPrimary: '#e0e0e0',
  textSecondary: '#888',
  textMuted: '#666',
  textAccent: '#60a5fa',
  textSuccess: '#34d399',
  textWarning: '#fbbf24',
  textDanger: '#f87171',
  accentPrimary: '#4f46e5',
  accentPrimaryHover: '#6366f1',
  accentPrimaryActive: '#7c3aed',
  accentSecondary: '#818cf8',
  toneColors: ['#60a5fa', '#34d399', '#fbbf24', '#f87171'],
  boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
  boxShadowCard: '0 10px 40px rgba(0,0,0,0.4)',
  boxShadowMenu: '0 8px 24px rgba(0,0,0,0.4)',
  micShadow: 'rgba(79, 70, 229, 0.4)',
  micBg: '#4f46e5',
  micBgActive: '#6366f1',
  ratingAgain: '#dc2626',
  ratingHard: '#d97706',
  ratingGood: '#059669',
  ratingEasy: '#2563eb',
  codeBg: '#0f0f1a',
  codeText: '#4f46e5',
  linkColor: '#60a5fa',
};

export const DEFAULT_DARK_FONTS: ThemeFonts = {
  english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
  pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
  mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif",
  mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
};

export const DEFAULT_DARK_SIZES: ThemeSizes = {
  cardFrontHanzi: 120,
  cardFrontPinyin: 48,
  cardBackHanzi: 24,
  cardBackPinyin: 54,
  cardBackExtra: 14,
  toneLabel: 10,
  resultScore: 48,
};

export const DEFAULT_LIGHT_COLORS: ThemeColors = {
  bgPrimary: '#f5f5f5',
  bgSurface: '#ffffff',
  bgSurfaceHover: '#e8e8e8',
  bgInput: '#f0f0f0',
  bgOverlay: 'rgba(0,0,0,0.3)',
  bgCard: '#ffffff',
  bgCardShadow: 'rgba(0,0,0,0.1)',
  bgProgress: '#e0e0e0',
  bgSuccess: '#d1fae5',
  bgWarning: '#fef3c7',
  bgDanger: '#fee2e2',
  bgGradientStart: '#f0f0ff',
  bgGradientEnd: '#e8e8f8',
  borderSubtle: '#e0e0e0',
  borderAccent: '#4f46e5',
  textPrimary: '#1a1a2e',
  textSecondary: '#555555',
  textMuted: '#888888',
  textAccent: '#4f46e5',
  textSuccess: '#059669',
  textWarning: '#d97706',
  textDanger: '#dc2626',
  accentPrimary: '#4f46e5',
  accentPrimaryHover: '#6366f1',
  accentPrimaryActive: '#7c3aed',
  accentSecondary: '#818cf8',
  toneColors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'],
  boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
  boxShadowCard: '0 10px 40px rgba(0,0,0,0.08)',
  boxShadowMenu: '0 8px 24px rgba(0,0,0,0.12)',
  micShadow: 'rgba(79, 70, 229, 0.3)',
  micBg: '#4f46e5',
  micBgActive: '#6366f1',
  ratingAgain: '#dc2626',
  ratingHard: '#d97706',
  ratingGood: '#059669',
  ratingEasy: '#2563eb',
  codeBg: '#f0f0f0',
  codeText: '#4f46e5',
  linkColor: '#4f46e5',
};

export const DEFAULT_LIGHT_FONTS: ThemeFonts = {
  english: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
  pinyin: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif",
  mandarin: "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'SimHei', sans-serif",
  mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
};

export const DEFAULT_LIGHT_SIZES: ThemeSizes = {
  cardFrontHanzi: 120,
  cardFrontPinyin: 48,
  cardBackHanzi: 24,
  cardBackPinyin: 54,
  cardBackExtra: 14,
  toneLabel: 10,
  resultScore: 48,
};

export const DEFAULT_SEPIA_COLORS: ThemeColors = {
  bgPrimary: '#f4ecd8',
  bgSurface: '#faf3e0',
  bgSurfaceHover: '#f0e8d0',
  bgInput: '#efe5cc',
  bgOverlay: 'rgba(60,40,10,0.4)',
  bgCard: '#faf3e0',
  bgCardShadow: 'rgba(60,40,10,0.15)',
  bgProgress: '#e0d5b8',
  bgSuccess: '#d4e8c8',
  bgWarning: '#f5e6b8',
  bgDanger: '#f0c8b8',
  bgGradientStart: '#f4ecd8',
  bgGradientEnd: '#e8dcc0',
  borderSubtle: '#d4c8a8',
  borderAccent: '#8b6914',
  textPrimary: '#3c2415',
  textSecondary: '#6b5a42',
  textMuted: '#9a8a70',
  textAccent: '#8b6914',
  textSuccess: '#4a7c3f',
  textWarning: '#a67c00',
  textDanger: '#a63d2a',
  accentPrimary: '#8b6914',
  accentPrimaryHover: '#a67c00',
  accentPrimaryActive: '#b8890a',
  accentSecondary: '#c49b2a',
  toneColors: ['#2563eb', '#16a34a', '#d97706', '#dc2626'],
  boxShadow: '0 20px 60px rgba(60,40,10,0.12)',
  boxShadowCard: '0 10px 40px rgba(60,40,10,0.1)',
  boxShadowMenu: '0 8px 24px rgba(60,40,10,0.15)',
  micShadow: 'rgba(139, 105, 20, 0.3)',
  micBg: '#8b6914',
  micBgActive: '#a67c00',
  ratingAgain: '#dc2626',
  ratingHard: '#d97706',
  ratingGood: '#16a34a',
  ratingEasy: '#2563eb',
  codeBg: '#efe5cc',
  codeText: '#8b6914',
  linkColor: '#8b6914',
};

export const DEFAULT_SEPIA_FONTS: ThemeFonts = {
  english: "'Georgia', 'Noto Serif', serif",
  pinyin: "'Georgia', 'Noto Serif', serif",
  mandarin: "'Noto Serif SC', 'Source Han Serif SC', 'SimSun', serif",
  mono: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
};

export const DEFAULT_SEPIA_SIZES: ThemeSizes = {
  cardFrontHanzi: 120,
  cardFrontPinyin: 48,
  cardBackHanzi: 24,
  cardBackPinyin: 54,
  cardBackExtra: 14,
  toneLabel: 10,
  resultScore: 48,
};

export const DEFAULT_HIGH_CONTRAST_COLORS: ThemeColors = {
  bgPrimary: '#000000',
  bgSurface: '#0a0a0a',
  bgSurfaceHover: '#1a1a1a',
  bgInput: '#000000',
  bgOverlay: 'rgba(0,0,0,0.6)',
  bgCard: '#111111',
  bgCardShadow: 'rgba(0,0,0,0.6)',
  bgProgress: '#333333',
  bgSuccess: '#002200',
  bgWarning: '#222200',
  bgDanger: '#220000',
  bgGradientStart: '#000000',
  bgGradientEnd: '#0a0a0a',
  borderSubtle: '#444444',
  borderAccent: '#00ffff',
  textPrimary: '#ffffff',
  textSecondary: '#cccccc',
  textMuted: '#888888',
  textAccent: '#00ffff',
  textSuccess: '#00ff00',
  textWarning: '#ffff00',
  textDanger: '#ff0000',
  accentPrimary: '#00ffff',
  accentPrimaryHover: '#33ffff',
  accentPrimaryActive: '#66ffff',
  accentSecondary: '#ff00ff',
  toneColors: ['#00ffff', '#00ff00', '#ffff00', '#ff0000'],
  boxShadow: '0 20px 60px rgba(0,0,0,0.7)',
  boxShadowCard: '0 10px 40px rgba(0,0,0,0.5)',
  boxShadowMenu: '0 8px 24px rgba(0,0,0,0.6)',
  micShadow: 'rgba(0, 255, 255, 0.4)',
  micBg: '#00ffff',
  micBgActive: '#33ffff',
  ratingAgain: '#ff0000',
  ratingHard: '#ffff00',
  ratingGood: '#00ff00',
  ratingEasy: '#00ffff',
  codeBg: '#000000',
  codeText: '#00ffff',
  linkColor: '#00ffff',
};

export const DEFAULT_HIGH_CONTRAST_FONTS: ThemeFonts = {
  english: "'Arial', 'Segoe UI', sans-serif",
  pinyin: "'Arial', 'Segoe UI', sans-serif",
  mandarin: "'Microsoft YaHei', 'SimHei', sans-serif",
  mono: "'Consolas', 'Courier New', monospace",
};

export const DEFAULT_HIGH_CONTRAST_SIZES: ThemeSizes = {
  cardFrontHanzi: 120,
  cardFrontPinyin: 48,
  cardBackHanzi: 24,
  cardBackPinyin: 54,
  cardBackExtra: 14,
  toneLabel: 10,
  resultScore: 48,
};

export const BUILTIN_THEMES: Theme[] = [
  {
    id: 'dark',
    name: 'Dark',
    colors: { ...DEFAULT_DARK_COLORS },
    fonts: { ...DEFAULT_DARK_FONTS },
    sizes: { ...DEFAULT_DARK_SIZES },
    isDark: true,
    isCustom: false,
  },
  {
    id: 'light',
    name: 'Light',
    colors: { ...DEFAULT_LIGHT_COLORS },
    fonts: { ...DEFAULT_LIGHT_FONTS },
    sizes: { ...DEFAULT_LIGHT_SIZES },
    isDark: false,
    isCustom: false,
  },
  {
    id: 'sepia',
    name: 'Sepia',
    colors: { ...DEFAULT_SEPIA_COLORS },
    fonts: { ...DEFAULT_SEPIA_FONTS },
    sizes: { ...DEFAULT_SEPIA_SIZES },
    isDark: false,
    isCustom: false,
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    colors: { ...DEFAULT_HIGH_CONTRAST_COLORS },
    fonts: { ...DEFAULT_HIGH_CONTRAST_FONTS },
    sizes: { ...DEFAULT_HIGH_CONTRAST_SIZES },
    isDark: true,
    isCustom: false,
  },
];

export const SYSTEM_FONTS = [
  'System Default',
  'Arial',
  'Helvetica',
  'Verdana',
  'Trebuchet MS',
  'Geneva',
  'Tahoma',
  'Segoe UI',
  'Inter',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Noto Sans SC',
  'Noto Sans TC',
  'PingFang SC',
  'PingFang TC',
  'Microsoft YaHei',
  'SimHei',
  'SimSun',
  'KaiTi',
  'FangSong',
  'STXihei',
  'STKaiti',
  'STSong',
  'Noto Serif SC',
  'Noto Serif TC',
  'Source Han Serif SC',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Consolas',
  'Fira Code',
  'Cascadia Code',
  'Monaco',
];

export function getThemeById(id: string, customThemes: Theme[] = []): Theme | null {
  const builtin = BUILTIN_THEMES.find(t => t.id === id);
  if (builtin) return { ...builtin, colors: { ...builtin.colors }, fonts: { ...builtin.fonts }, sizes: { ...builtin.sizes } };
  const custom = customThemes.find(t => t.id === id);
  if (custom) return { ...custom, colors: { ...custom.colors }, fonts: { ...custom.fonts } };
  return null;
}

export function getAllThemes(customThemes: Theme[] = []): Theme[] {
  return [...BUILTIN_THEMES, ...customThemes];
}
