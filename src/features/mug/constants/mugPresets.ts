import type {
  MugColorPreset,
  MugDesign,
  MugLayoutMode,
  MugSizePreset,
  MugThemePreset,
} from '../types/mug';

export const STORAGE_MUG_KEY = 'customFotoStrip.mug.v1';

export const MUG_SIZE_PRESETS: MugSizePreset[] = [
  { id: '11oz', label: '11 oz Standar', subtitle: '200 × 95 mm', widthMm: 200, heightMm: 95 },
  { id: '11oz-full', label: '11 oz Full Wrap', subtitle: '210 × 95 mm', widthMm: 210, heightMm: 95 },
  { id: '15oz', label: '15 oz Besar', subtitle: '228 × 105 mm', widthMm: 228, heightMm: 105 },
  { id: '8oz', label: '8 oz Mini', subtitle: '180 × 80 mm', widthMm: 180, heightMm: 80 },
];

export const MUG_COLOR_PRESETS: MugColorPreset[] = [
  { id: 'white', label: 'Putih Polos', bodyColor: '#ffffff', innerColor: '#f8fafc', handleColor: '#ffffff' },
  { id: 'black-inner', label: 'Hitam Dalam', bodyColor: '#ffffff', innerColor: '#1e293b', handleColor: '#1e293b' },
  { id: 'red-inner', label: 'Merah', bodyColor: '#ffffff', innerColor: '#dc2626', handleColor: '#dc2626' },
  { id: 'navy-inner', label: 'Biru Navy', bodyColor: '#ffffff', innerColor: '#1d4ed8', handleColor: '#1d4ed8' },
  { id: 'pink-inner', label: 'Merah Muda', bodyColor: '#ffffff', innerColor: '#ec4899', handleColor: '#ec4899' },
  { id: 'green-inner', label: 'Hijau Botol', bodyColor: '#ffffff', innerColor: '#15803d', handleColor: '#15803d' },
  { id: 'yellow-inner', label: 'Kuning', bodyColor: '#ffffff', innerColor: '#eab308', handleColor: '#eab308' },
  { id: 'full-black', label: 'Full Hitam', bodyColor: '#18181b', innerColor: '#09090b', handleColor: '#18181b' },
];

export const MUG_THEME_PRESETS: MugThemePreset[] = [
  {
    id: 'clean-white',
    label: 'Putih Bersih',
    bgColor: '#ffffff',
    frameColor: '#e2e8f0',
    textColor: '#0f172a',
    subtitleColor: '#475569',
    borderWidthMm: 0.8,
  },
  {
    id: 'warm-cream',
    label: 'Kopi Hangat',
    bgColor: '#f5efe6',
    frameColor: '#b08968',
    textColor: '#3e2723',
    subtitleColor: '#6d4c41',
    borderWidthMm: 1.2,
  },
  {
    id: 'midnight',
    label: 'Malam Elegan',
    bgColor: '#111827',
    frameColor: '#d4af37',
    textColor: '#f8fafc',
    subtitleColor: '#cbd5e1',
    borderWidthMm: 1.0,
  },
  {
    id: 'blush',
    label: 'Pastel Floral',
    bgColor: '#fdf2f8',
    frameColor: '#f472b6',
    textColor: '#831843',
    subtitleColor: '#9d174d',
    borderWidthMm: 1.0,
  },
  {
    id: 'ocean',
    label: 'Biru Laut',
    bgColor: '#eff6ff',
    frameColor: '#3b82f6',
    textColor: '#1e3a8a',
    subtitleColor: '#2563eb',
    borderWidthMm: 1.0,
  },
  {
    id: 'sage',
    label: 'Hijau Sage',
    bgColor: '#ecfdf5',
    frameColor: '#10b981',
    textColor: '#064e3b',
    subtitleColor: '#047857',
    borderWidthMm: 1.0,
  },
];

export const MUG_LAYOUT_OPTIONS: Array<{ id: MugLayoutMode; label: string; desc: string }> = [
  { id: 'full', label: '1 Foto Penuh', desc: 'Menyeluruh keliling mug' },
  { id: 'dual', label: '2 Sisi Mug', desc: 'Depan & belakang gagang' },
  { id: 'collage3', label: '3 Foto Kolase', desc: 'Tiga bingkai berjajar' },
  { id: 'strip', label: 'Dari Foto Strip', desc: 'Pasang desain strip aktif' },
];

export function createDefaultMugDesign(): MugDesign {
  return {
    name: 'Mug Kustom Baru',
    sizePresetId: '11oz',
    widthMm: 200,
    heightMm: 95,
    layout: 'dual',
    mugColorPresetId: 'white',
    bodyColor: '#ffffff',
    innerColor: '#f8fafc',
    handleColor: '#ffffff',
    bgColor: '#f5efe6',
    bgImage: '',
    bgImageOpacity: 0.9,
    frameColor: '#b08968',
    frameBorderMm: 1.0,
    photoRadiusMm: 2.5,
    photos: [
      { id: 0, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
      { id: 1, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
      { id: 2, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
    ],
    showText: true,
    title: 'KOPI & KENANGAN',
    subtitle: 'Edisi Spesial 2026',
    textColor: '#3e2723',
    subtitleColor: '#6d4c41',
    textPosition: 'bottom',
    textAlign: 'center',
    titleSizePct: 8.5,
    mirrorForSublimation: false,
    stripAccentBg: '#ffffff',
    stripCopies: 2,
  };
}
