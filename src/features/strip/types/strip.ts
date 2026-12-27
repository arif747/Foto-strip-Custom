export type PhotoFilter =
  | 'normal'
  | 'grayscale'
  | 'sepia'
  | 'warm'
  | 'cool'
  | 'vintage';

export type SidePattern = 'checker' | 'sprocket' | 'solid' | 'stripes';

export type StripShape = 'rect' | 'circle';

export type PhotoCount = 1 | 3;

export type BgImageFit = 'cover' | 'contain' | 'repeat';

export type BgImageTarget = 'full' | 'sides' | 'center';

export type BorderSizeValue = '0.2mm' | '0.4mm' | '0.7mm' | '1mm';

export type OrnamentSizeValue = '6px' | '9px' | '13px' | '17px';

export type AppView = 'editor' | 'mug' | 'print' | 'projects';

export type EditorTab = 'photos' | 'theme' | 'colors' | 'ornaments';

export type PrintPaperMode = 'single' | '4r' | 'a4';

export interface StripColors {
  border: string;
  bg: string;
  photoBg: string;
  photoBorder: string;
  checker1: string;
  checker2: string;
  bar: string;
  borderSize: BorderSizeValue;
}

export interface PhotoSlot {
  id: number;
  src: string;
  zoom: number; // 1 to 2.5
  offsetX: number; // -50 to 50 (%)
  offsetY: number; // -50 to 50 (%)
  rotation: number; // 0, 90, 180, 270
  filter: PhotoFilter;
}

export interface StickerItem {
  id: string;
  kind: 'image' | 'emoji';
  src: string; // Data URL for image, emoji character for emoji
  left: number; // 0 to 100 (%) relative to strip width
  top: number; // 0 to 100 (%) relative to strip height
  sizePct: number; // Width relative to strip width (%) e.g., 20 = 20%
  rotation: number; // -180 to 180 deg
  opacity: number; // 0.2 to 1
}

export interface StripDecor {
  enabled: boolean;
  symbol: string; // 'none' or emoji
  sizePx: number; // 6, 9, 13, 17
  useClassicCorners: boolean; // matches prototype's top sparkle, left/right ornament, bottom fire when cinema
}

export interface StripDesign {
  name: string;
  widthMm: number;
  heightMm: number;
  shape?: StripShape;
  photoCount?: PhotoCount;
  themeId: string;
  sidePattern: SidePattern;
  colors: StripColors;
  photos: [PhotoSlot, PhotoSlot, PhotoSlot];
  ornament: string; // '🧡', '💗', ..., 'none'
  ornamentSize: OrnamentSizeValue;
  caption: string;
  captionColor: string;
  showCaption: boolean;
  stickers: StickerItem[];
  bgImage?: string;
  bgImageFit?: BgImageFit;
  bgImageOpacity?: number;
  bgImageTarget?: BgImageTarget;
}

export interface StripSizePreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  shape: StripShape;
  photoCount: PhotoCount;
  isCustom?: boolean;
}

export interface SavedProject {
  id: string;
  name: string;
  updatedAt: string;
  design: StripDesign;
}

export interface ThemePreset {
  id: string;
  name: string;
  colors: {
    border: string;
    bg: string;
    photoBorder: string;
    checker1: string;
    checker2: string;
    bar: string;
    captionColor: string;
  };
  ornament: string;
}

export type PrintSlotMode = 'same' | 'custom';

export interface PrintSettings {
  paper: PrintPaperMode;
  copies: number;
  gapMm: number;
  showCutMarks: boolean;
  orientation: 'portrait' | 'landscape';
  slotMode?: PrintSlotMode;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
}
