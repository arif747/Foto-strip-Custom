import type { PhotoFilter, PhotoSlot } from '../../strip/types/strip';

export type MugLayoutMode = 'full' | 'dual' | 'collage3' | 'strip';

export type MugTextPosition = 'top' | 'center' | 'bottom';

export type MugTextAlign = 'left' | 'center' | 'right';

export type MugPreviewMode = 'split' | '3d' | 'flat';

export interface MugSizePreset {
  id: string;
  label: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
}

export interface MugColorPreset {
  id: string;
  label: string;
  bodyColor: string;
  innerColor: string;
  handleColor: string;
}

export interface MugThemePreset {
  id: string;
  label: string;
  bgColor: string;
  frameColor: string;
  textColor: string;
  subtitleColor: string;
  borderWidthMm: number;
}

export interface MugDesign {
  name: string;
  sizePresetId: string;
  widthMm: number;
  heightMm: number;
  layout: MugLayoutMode;
  mugColorPresetId: string;
  bodyColor: string;
  innerColor: string;
  handleColor: string;
  bgColor: string;
  bgImage: string;
  bgImageOpacity: number;
  frameColor: string;
  frameBorderMm: number;
  photoRadiusMm: number;
  photos: [PhotoSlot, PhotoSlot, PhotoSlot];
  showText: boolean;
  title: string;
  subtitle: string;
  textColor: string;
  subtitleColor: string;
  textPosition: MugTextPosition;
  textAlign: MugTextAlign;
  titleSizePct: number; // relative to wrap height (%)
  mirrorForSublimation: boolean;
  stripAccentBg: string;
  stripCopies: 1 | 2;
  photoFilterPreset?: PhotoFilter;
}
