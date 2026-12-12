/**
 * Built-in theme presets (docs/features/theme.md, "Theme Presets"). Defined once here:
 * the admin gallery reads them from the API, the portal only receives the resolved tokens.
 */
export interface ThemeTokens {
  bg: string;
  surface: string;
  border: string;
  text: string;
  muted: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
}

export interface ThemePreset {
  key: string;
  name: string;
  description: string;
  defaultMode: 'dark' | 'light';
  dark: ThemeTokens;
  light: ThemeTokens;
}

const lightBase = { bg: '#f8fafc', surface: '#ffffff', border: '#e2e8f0', text: '#0f172a', muted: '#475569', onPrimary: '#ffffff' };

export const THEME_PRESETS: ThemePreset[] = [
  {
    key: 'midnight-blue',
    name: 'Midnight Blue',
    description: 'Navy and blue with the particle network (default).',
    defaultMode: 'dark',
    dark: { bg: '#0f172a', surface: '#111a2e', border: '#1e293b', text: '#f1f5f9', muted: '#94a3b8', primary: '#4f7cff', primaryHover: '#3b6cf6', onPrimary: '#ffffff' },
    light: { ...lightBase, primary: '#3b6cf6', primaryHover: '#2f5be0' },
  },
  {
    key: 'ocean',
    name: 'Ocean',
    description: 'Deep teal and cyan.',
    defaultMode: 'dark',
    dark: { bg: '#042f2e', surface: '#063b3a', border: '#0f4c4a', text: '#ecfeff', muted: '#99c9c7', primary: '#22d3ee', primaryHover: '#06b6d4', onPrimary: '#042f2e' },
    light: { ...lightBase, bg: '#f0fdfa', border: '#ccfbf1', primary: '#0e7490', primaryHover: '#155e75' },
  },
  {
    key: 'forest',
    name: 'Forest',
    description: 'Dark green and emerald.',
    defaultMode: 'dark',
    dark: { bg: '#052e16', surface: '#073b1d', border: '#14532d', text: '#f0fdf4', muted: '#9ac9a8', primary: '#34d399', primaryHover: '#10b981', onPrimary: '#052e16' },
    light: { ...lightBase, bg: '#f0fdf4', border: '#dcfce7', primary: '#047857', primaryHover: '#065f46' },
  },
  {
    key: 'sunset',
    name: 'Sunset',
    description: 'Charcoal and warm orange.',
    defaultMode: 'dark',
    dark: { bg: '#1c1917', surface: '#292524', border: '#3f3a36', text: '#fafaf9', muted: '#a8a29e', primary: '#fb923c', primaryHover: '#f97316', onPrimary: '#1c1917' },
    light: { ...lightBase, bg: '#fffbf5', border: '#fde5cc', primary: '#c2410c', primaryHover: '#9a3412' },
  },
  {
    key: 'purple-neon',
    name: 'Purple Neon',
    description: 'Near-black and violet glow.',
    defaultMode: 'dark',
    dark: { bg: '#0c0a1d', surface: '#16132e', border: '#2a2550', text: '#f5f3ff', muted: '#a5a0c8', primary: '#a78bfa', primaryHover: '#8b5cf6', onPrimary: '#0c0a1d' },
    light: { ...lightBase, bg: '#faf5ff', border: '#ede9fe', primary: '#6d28d9', primaryHover: '#5b21b6' },
  },
  {
    key: 'black-gold',
    name: 'Black & Gold',
    description: 'Pure black with a warm metallic gold accent.',
    defaultMode: 'dark',
    dark: { bg: '#0a0a0a', surface: '#14120e', border: '#2b261b', text: '#faf6ea', muted: '#a9a08a', primary: '#d4af37', primaryHover: '#e6c25a', onPrimary: '#0a0a0a' },
    light: { bg: '#fdfbf5', surface: '#ffffff', border: '#ebe2c8', text: '#1a1712', muted: '#5c5444', primary: '#8a6a12', primaryHover: '#6f550e', onPrimary: '#ffffff' },
  },
  {
    key: 'minimal',
    name: 'Minimal',
    description: 'Black and white, no color.',
    defaultMode: 'light',
    dark: { bg: '#0a0a0a', surface: '#171717', border: '#262626', text: '#fafafa', muted: '#a3a3a3', primary: '#fafafa', primaryHover: '#e5e5e5', onPrimary: '#0a0a0a' },
    light: { bg: '#ffffff', surface: '#ffffff', border: '#e5e5e5', text: '#111827', muted: '#525252', primary: '#111827', primaryHover: '#000000', onPrimary: '#ffffff' },
  },
  {
    key: 'paper',
    name: 'Paper',
    description: 'Cream and brown, calm and readable.',
    defaultMode: 'light',
    dark: { bg: '#1c1917', surface: '#26211d', border: '#3a332c', text: '#f5f0e8', muted: '#b5aa9a', primary: '#d97706', primaryHover: '#b45309', onPrimary: '#1c1917' },
    light: { bg: '#faf7f2', surface: '#fffdf8', border: '#ebe3d6', text: '#292524', muted: '#6b5e51', primary: '#92400e', primaryHover: '#78350f', onPrimary: '#ffffff' },
  },
];

/** Preset tokens with the admin's primary color applied to both modes (when set). */
export function resolveTheme(presetKey: string | undefined, primaryColor?: string | null) {
  const preset = THEME_PRESETS.find((p) => p.key === presetKey) ?? THEME_PRESETS[0]!;
  const apply = (t: ThemeTokens): ThemeTokens => (primaryColor ? { ...t, primary: primaryColor, primaryHover: primaryColor } : t);
  return { preset: preset.key, dark: apply(preset.dark), light: apply(preset.light) };
}
