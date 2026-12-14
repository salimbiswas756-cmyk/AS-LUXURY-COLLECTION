export const COLOR_PRESETS = [
  'Black',
  'White',
  'Navy',
  'Cream',
  'Burgundy',
  'Olive',
  'Red',
  'Blue',
  'Gold',
  'Emerald',
  'Pink',
  'Grey',
  'Brown',
] as const;

const COLOR_MAP: Record<string, string> = {
  black: '#1C1917',
  obsidian: '#1C1917',
  noir: '#1C1917',
  white: '#FFFFFF',
  ivory: '#F5F0E6',
  cream: '#F3ECE0',
  beige: '#D6C7B2',
  sand: '#D6C7B2',
  khaki: '#BDB095',
  navy: '#1E3A8A',
  midnight: '#1E293B',
  blue: '#2563EB',
  sky: '#38BDF8',
  teal: '#0D9488',
  emerald: '#059669',
  green: '#16A34A',
  olive: '#556B2F',
  mint: '#6EE7B7',
  burgundy: '#7F1D1D',
  maroon: '#7F1D1D',
  wine: '#722F37',
  red: '#DC2626',
  crimson: '#BE123C',
  coral: '#F97316',
  orange: '#EA580C',
  gold: '#C6973E',
  champagne: '#E6D2A2',
  yellow: '#EAB308',
  pink: '#EC4899',
  rose: '#F43F5E',
  blush: '#FBCFE8',
  purple: '#7C3AED',
  lavender: '#A78BFA',
  silver: '#CBD5E1',
  grey: '#64748B',
  gray: '#64748B',
  charcoal: '#334155',
  brown: '#78350F',
  espresso: '#451A03',
  chocolate: '#5C3317',
  camel: '#B48350',
  tan: '#C19A6B',
};

export function getColorHex(colorName: string): string {
  const clean = colorName.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(clean)) {
    return clean;
  }
  const lower = clean.toLowerCase();
  if (COLOR_MAP[lower]) return COLOR_MAP[lower];
  for (const [key, hex] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return '#94A3B8';
}

export function formatVariantWithColor(variant: string, color?: string): string {
  const v = variant.trim();
  const c = color?.trim();
  if (!c) return v;
  if (!v) return c;
  if (v.toLowerCase() === c.toLowerCase()) return v;
  return `${v} · ${c}`;
}
