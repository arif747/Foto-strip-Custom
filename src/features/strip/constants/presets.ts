import type {
  BorderSizeValue,
  OrnamentSizeValue,
  PhotoFilter,
  PrintPaperMode,
  SidePattern,
  StripDesign,
  StripSizePreset,
  ThemePreset,
} from '../types/strip';

export const STORAGE_CURRENT_KEY = 'customFotoStrip.current.v1';
export const STORAGE_PROJECTS_KEY = 'customFotoStrip.projects.v1';
export const STORAGE_DARKMODE_KEY = 'customFotoStrip.darkMode.v1';
export const STORAGE_SIZE_PRESETS_KEY = 'customFotoStrip.sizePresets.v1';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'cinema',
    name: 'Cinema Love',
    colors: {
      border: '#111111',
      bg: '#222222',
      photoBorder: '#ffffff',
      checker1: '#ffffff',
      checker2: '#222222',
      bar: '#000000',
      captionColor: '#f8fafc',
    },
    ornament: '🧡',
  },
  {
    id: 'fire',
    name: 'Fire',
    colors: {
      border: '#ff6b00',
      bg: '#351400',
      photoBorder: '#ffcc00',
      checker1: '#ffb000',
      checker2: '#5c1b00',
      bar: '#000000',
      captionColor: '#fde68a',
    },
    ornament: '🔥',
  },
  {
    id: 'floral',
    name: 'Floral',
    colors: {
      border: '#d48aab',
      bg: '#fff0f5',
      photoBorder: '#f3b5d0',
      checker1: '#ffffff',
      checker2: '#e7a7c1',
      bar: '#d48aab',
      captionColor: '#831843',
    },
    ornament: '🌸',
  },
  {
    id: 'pink',
    name: 'Pink Love',
    colors: {
      border: '#ec4899',
      bg: '#fce7f3',
      photoBorder: '#f9a8d4',
      checker1: '#ffffff',
      checker2: '#db2777',
      bar: '#be185d',
      captionColor: '#ffffff',
    },
    ornament: '💗',
  },
  {
    id: 'gold',
    name: 'Elegant Gold',
    colors: {
      border: '#b8860b',
      bg: '#272018',
      photoBorder: '#d4af37',
      checker1: '#f5d98b',
      checker2: '#302518',
      bar: '#b8860b',
      captionColor: '#1f160a',
    },
    ornament: '✨',
  },
  {
    id: 'pastel',
    name: 'Pastel',
    colors: {
      border: '#a78bfa',
      bg: '#f5f3ff',
      photoBorder: '#c4b5fd',
      checker1: '#ffffff',
      checker2: '#c4b5fd',
      bar: '#8b5cf6',
      captionColor: '#ffffff',
    },
    ornament: '🎀',
  },
  {
    id: 'blue',
    name: 'Ocean Blue',
    colors: {
      border: '#2563eb',
      bg: '#dbeafe',
      photoBorder: '#60a5fa',
      checker1: '#ffffff',
      checker2: '#1d4ed8',
      bar: '#1e40af',
      captionColor: '#ffffff',
    },
    ornament: '⭐',
  },
  {
    id: 'black',
    name: 'Black Elegant',
    colors: {
      border: '#111111',
      bg: '#111111',
      photoBorder: '#aaaaaa',
      checker1: '#eeeeee',
      checker2: '#444444',
      bar: '#000000',
      captionColor: '#e2e8f0',
    },
    ornament: '✨',
  },
];

export const ORNAMENT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '🧡', label: 'Love Orange' },
  { value: '💗', label: 'Pink Love' },
  { value: '🌸', label: 'Bunga' },
  { value: '🔥', label: 'Api' },
  { value: '⭐', label: 'Bintang' },
  { value: '✨', label: 'Sparkle' },
  { value: '🎀', label: 'Pita' },
  { value: '🦋', label: 'Kupu-kupu' },
  { value: '🌼', label: 'Bunga Matahari' },
  { value: 'none', label: 'Tanpa Ornamen' },
];

export const QUICK_STICKER_EMOJIS = [
  '🧡',
  '💗',
  '🌸',
  '🔥',
  '⭐',
  '✨',
  '🎀',
  '🦋',
  '🌼',
  '💫',
  '🌙',
  '🎞️',
  '📸',
  '🍀',
  '💎',
  '🫶',
];

export const ORNAMENT_SIZE_OPTIONS: Array<{ value: OrnamentSizeValue; label: string; px: number }> = [
  { value: '6px', label: 'Kecil (6px)', px: 6 },
  { value: '9px', label: 'Normal (9px)', px: 9 },
  { value: '13px', label: 'Besar (13px)', px: 13 },
  { value: '17px', label: 'Sangat Besar (17px)', px: 17 },
];

export const BORDER_SIZE_OPTIONS: Array<{ value: BorderSizeValue; label: string; mm: number }> = [
  { value: '0.2mm', label: 'Tipis (0.2 mm)', mm: 0.2 },
  { value: '0.4mm', label: 'Normal (0.4 mm)', mm: 0.4 },
  { value: '0.7mm', label: 'Tebal (0.7 mm)', mm: 0.7 },
  { value: '1mm', label: 'Ekstra Tebal (1.0 mm)', mm: 1.0 },
];

export const SIDE_PATTERN_OPTIONS: Array<{ value: SidePattern; label: string }> = [
  { value: 'checker', label: 'Motif Kotak Film' },
  { value: 'sprocket', label: 'Lubang Klise 35mm' },
  { value: 'stripes', label: 'Garis Film' },
  { value: 'solid', label: 'Polos' },
];

export const STRIP_SIZE_PRESETS: StripSizePreset[] = [
  { id: 'mini', label: 'Mini Klasik', widthMm: 23, heightMm: 53, shape: 'rect', photoCount: 3 },
  { id: 'medium', label: 'Medium', widthMm: 38, heightMm: 100, shape: 'rect', photoCount: 3 },
  { id: 'classic2x6', label: 'Photobox 2×6"', widthMm: 50, heightMm: 150, shape: 'rect', photoCount: 3 },
  { id: 'rect30x47', label: '30×47 (1 Foto)', widthMm: 30, heightMm: 47, shape: 'rect', photoCount: 1 },
  { id: 'rect269x439', label: '26,9×43,9 mm', widthMm: 26.9, heightMm: 43.9, shape: 'rect', photoCount: 1 },
  { id: 'circle36', label: 'Bulat 36 mm', widthMm: 36, heightMm: 36, shape: 'circle', photoCount: 1 },
];

export function formatMmValue(val: number): string {
  return Number.isInteger(val) ? String(val) : String(val).replace('.', ',');
}

export function formatStripDimension(
  widthMm: number,
  heightMm: number,
  shape: 'rect' | 'circle' = 'rect'
): string {
  if (shape === 'circle') {
    return `Ø ${formatMmValue(widthMm)} mm`;
  }
  return `${formatMmValue(widthMm)} × ${formatMmValue(heightMm)} mm`;
}

export const PHOTO_FILTER_OPTIONS: Array<{ value: PhotoFilter; label: string; css: string }> = [
  { value: 'normal', label: 'Normal', css: 'none' },
  { value: 'warm', label: 'Hangat', css: 'contrast(1.04) saturate(1.18) sepia(0.14)' },
  { value: 'cool', label: 'Sejuk', css: 'contrast(1.05) saturate(0.92) hue-rotate(-10deg)' },
  { value: 'grayscale', label: 'Hitam Putih', css: 'grayscale(1) contrast(1.1)' },
  { value: 'sepia', label: 'Sepia', css: 'sepia(0.85) contrast(1.05)' },
  { value: 'vintage', label: 'Vintage Film', css: 'sepia(0.28) contrast(1.08) brightness(1.04) saturate(0.86)' },
];

export function getFilterCss(filter: PhotoFilter): string {
  return PHOTO_FILTER_OPTIONS.find((f) => f.value === filter)?.css ?? 'none';
}

export function getPaperDimensions(
  mode: PrintPaperMode,
  stripW: number,
  stripH: number,
  orientation: 'portrait' | 'landscape'
): { widthMm: number; heightMm: number; label: string } {
  if (mode === 'single') {
    return { widthMm: stripW, heightMm: stripH, label: `Tunggal (${stripW} × ${stripH} mm)` };
  }
  const base =
    mode === '4r'
      ? { w: 102, h: 152, name: 'Kertas 4R' }
      : { w: 210, h: 297, name: 'Kertas A4' };
  const widthMm = orientation === 'portrait' ? base.w : base.h;
  const heightMm = orientation === 'portrait' ? base.h : base.w;
  return { widthMm, heightMm, label: `${base.name} (${widthMm} × ${heightMm} mm)` };
}

export function createDefaultDesign(): StripDesign {
  const cinema = THEME_PRESETS[0];
  return {
    name: 'Foto Strip Baru',
    widthMm: 23,
    heightMm: 53,
    shape: 'rect',
    photoCount: 3,
    themeId: cinema.id,
    sidePattern: 'checker',
    colors: {
      border: cinema.colors.border,
      bg: cinema.colors.bg,
      photoBg: '#171717',
      photoBorder: cinema.colors.photoBorder,
      checker1: cinema.colors.checker1,
      checker2: cinema.colors.checker2,
      bar: cinema.colors.bar,
      borderSize: '0.4mm',
    },
    photos: [
      { id: 0, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
      { id: 1, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
      { id: 2, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
    ],
    ornament: cinema.ornament,
    ornamentSize: '9px',
    caption: 'MEMORIES 2026',
    captionColor: cinema.colors.captionColor,
    showCaption: false,
    stickers: [],
    bgImage: '',
    bgImageFit: 'cover',
    bgImageOpacity: 1,
    bgImageTarget: 'full',
  };
}
