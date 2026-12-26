import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Info,
  Printer,
  Redo2,
  Save,
  Undo2,
  WifiOff,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { LeftEditorPanel } from './components/LeftEditorPanel';
import { MugStudioView } from './components/MugStudioView';
import { PhotoStripView } from './components/PhotoStripView';
import { PrintLayoutView } from './components/PrintLayoutView';
import { ProjectsView } from './components/ProjectsView';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import {
  STORAGE_MUG_KEY,
  createDefaultMugDesign,
} from './constants/mugPresets';
import {
  STORAGE_CURRENT_KEY,
  STORAGE_DARKMODE_KEY,
  STORAGE_PROJECTS_KEY,
  STORAGE_SIZE_PRESETS_KEY,
  THEME_PRESETS,
  createDefaultDesign,
  formatStripDimension,
} from './constants/presets';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  AppView,
  EditorTab,
  OrnamentSizeValue,
  PhotoCount,
  PhotoSlot,
  PrintSettings,
  SavedProject,
  SidePattern,
  StickerItem,
  StripColors,
  StripDesign,
  StripShape,
  StripSizePreset,
  ToastMessage,
} from './types/strip';
import type { MugDesign } from './types/mug';
import {
  computePrintGrid,
  exportPrintSheetPng,
  exportSingleStripPng,
} from './utils/exportCanvas';
import {
  downloadDataUrl,
  readImageFileOptimized,
  sanitizeFilename,
} from './utils/image';
import { exportMugWrapPng } from './utils/mugCanvas';

const CSS_PX_PER_MM = 96 / 25.4;

function loadInitialDesign(): StripDesign {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (!raw) return createDefaultDesign();
    const parsed = JSON.parse(raw) as Partial<StripDesign>;
    const base = createDefaultDesign();
    return {
      ...base,
      ...parsed,
      colors: { ...base.colors, ...(parsed.colors ?? {}) },
      photos:
        Array.isArray(parsed.photos) && parsed.photos.length === 3
          ? ([
              { ...base.photos[0], ...parsed.photos[0], id: 0 },
              { ...base.photos[1], ...parsed.photos[1], id: 1 },
              { ...base.photos[2], ...parsed.photos[2], id: 2 },
            ] as [PhotoSlot, PhotoSlot, PhotoSlot])
          : base.photos,
      stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
    };
  } catch {
    return createDefaultDesign();
  }
}

function loadSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCustomSizePresets(): StripSizePreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_SIZE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialMug(): MugDesign {
  try {
    const raw = localStorage.getItem(STORAGE_MUG_KEY);
    if (!raw) return createDefaultMugDesign();
    const parsed = JSON.parse(raw) as Partial<MugDesign>;
    const base = createDefaultMugDesign();
    return {
      ...base,
      ...parsed,
      photos:
        Array.isArray(parsed.photos) && parsed.photos.length === 3
          ? ([
              { ...base.photos[0], ...parsed.photos[0], id: 0 },
              { ...base.photos[1], ...parsed.photos[1], id: 1 },
              { ...base.photos[2], ...parsed.photos[2], id: 2 },
            ] as [PhotoSlot, PhotoSlot, PhotoSlot])
          : base.photos,
    };
  } catch {
    return createDefaultMugDesign();
  }
}

function cloneDesign(d: StripDesign): StripDesign {
  return JSON.parse(JSON.stringify(d)) as StripDesign;
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [design, setDesign] = useState<StripDesign>(loadInitialDesign);
  const [historyPast, setHistoryPast] = useState<StripDesign[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StripDesign[]>([]);
  const [projects, setProjects] = useState<SavedProject[]>(loadSavedProjects);
  const [customSizePresets, setCustomSizePresets] = useState<StripSizePreset[]>(loadCustomSizePresets);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [view, setView] = useState<AppView>('editor');
  const [editorTab, setEditorTab] = useState<EditorTab>('photos');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(2.8);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_DARKMODE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    paper: 'single',
    copies: 6,
    gapMm: 3,
    showCutMarks: true,
    orientation: 'portrait',
    slotMode: 'same',
  });
  const [printSlotOverrides, setPrintSlotOverrides] = useState<Record<number, StripDesign>>({});
  const [mug, setMug] = useState<MugDesign>(loadInitialMug);
  const [mugPrintDataUrl, setMugPrintDataUrl] = useState<string>('');

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const hiddenPhotoReplaceRef = useRef<HTMLInputElement | null>(null);
  const replacingSlotRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const stickerDragSnapshotRef = useRef<StripDesign | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Apply Tailwind v4 dark mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_DARKMODE_KEY, String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Persist current draft automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(design));
    } catch {
      // ignore quota warnings during auto-draft; explicit save shows toast
    }
  }, [design]);

  // Commit design changes with Undo history
  const commitDesign = useCallback(
    (updater: (prev: StripDesign) => StripDesign, recordHistory = true) => {
      setDesign((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setHistoryPast((past) => [...past.slice(-29), cloneDesign(prev)]);
          setHistoryFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setHistoryFuture((future) => [cloneDesign(design), ...future.slice(0, 29)]);
      setDesign(previous);
      showToast('Perubahan dibatalkan (Undo)');
      return past.slice(0, -1);
    });
  }, [design, showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setHistoryPast((past) => [...past.slice(-29), cloneDesign(design)]);
      setDesign(next);
      showToast('Perubahan diulangi (Redo)');
      return future.slice(1);
    });
  }, [design, showToast]);

  // Fit zoom automatically when strip dimensions change
  const fitZoom = useCallback((widthMm = design.widthMm, heightMm = design.heightMm) => {
    const availH = Math.max(320, window.innerHeight - 190);
    const availW = Math.max(240, window.innerWidth - 680);
    const scaleH = availH / (heightMm * CSS_PX_PER_MM);
    const scaleW = availW / (widthMm * CSS_PX_PER_MM);
    const ideal = Math.max(0.8, Math.min(4.2, Math.min(scaleH, scaleW)));
    setZoomScale(Number(ideal.toFixed(2)));
  }, [design.widthMm, design.heightMm]);

  useEffect(() => {
    fitZoom(design.widthMm, design.heightMm);
    // Run only once on mount to frame the strip comfortably
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save current project into localStorage projects list
  const handleSaveProject = useCallback(() => {
    const id = activeProjectId ?? `proj_${Date.now()}`;
    const entry: SavedProject = {
      id,
      name: design.name.trim() || 'Foto Strip Baru',
      updatedAt: new Date().toISOString(),
      design: cloneDesign(design),
    };

    const nextProjects = activeProjectId
      ? projects.map((p) => (p.id === activeProjectId ? entry : p))
      : [entry, ...projects];

    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(nextProjects));
      setProjects(nextProjects);
      setActiveProjectId(id);
      showToast('Desain berhasil disimpan di perangkat ini.', 'success');
    } catch {
      showToast('Penyimpanan penuh. Hapus proyek lama atau gunakan foto lebih kecil.', 'error');
    }
  }, [activeProjectId, design, projects, showToast]);

  // Export single strip PNG (300 DPI)
  const handleExportSinglePng = useCallback(async () => {
    setIsExporting(true);
    try {
      const dataUrl = await exportSingleStripPng(design, 300);
      downloadDataUrl(dataUrl, `${sanitizeFilename(design.name)}-${design.widthMm}x${design.heightMm}mm.png`);
      showToast('Foto strip PNG (300 DPI) berhasil diunduh.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengekspor gambar PNG.', 'error');
    } finally {
      setIsExporting(false);
    }
  }, [design, showToast]);

  // Export print sheet PNG (4R / A4)
  const handleExportSheetPng = useCallback(async () => {
    setIsExporting(true);
    try {
      const grid = computePrintGrid(design, printSettings);
      const slotDesigns =
        printSettings.slotMode === 'custom' && printSettings.paper !== 'single'
          ? Array.from({ length: grid.actualCopies }, (_, i) => printSlotOverrides[i])
          : undefined;
      const dataUrl = await exportPrintSheetPng(design, printSettings, 300, slotDesigns);
      downloadDataUrl(
        dataUrl,
        `${sanitizeFilename(design.name)}-lembar-${printSettings.paper}.png`
      );
      showToast('Lembar cetak PNG (300 DPI) berhasil diunduh.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat lembar cetak PNG.', 'error');
    } finally {
      setIsExporting(false);
    }
  }, [design, printSettings, printSlotOverrides, showToast]);

  // Per-slot print overrides handlers (Beda Tiap Strip on 4R / A4)
  const handleUploadPrintSlotPhotos = useCallback(
    async (slotIndex: number, files: FileList) => {
      const perSlot = design.photoCount ?? 3;
      const picked = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, perSlot);
      if (picked.length === 0) {
        showToast('Pilih file gambar (JPG, PNG, WebP).', 'error');
        return;
      }
      try {
        const results = await Promise.all(picked.map((f) => readImageFileOptimized(f)));
        setPrintSlotOverrides((prev) => {
          const base = prev[slotIndex] ? cloneDesign(prev[slotIndex]) : cloneDesign(design);
          const nextPhotos = [...base.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
          results.forEach((src, i) => {
            nextPhotos[i] = {
              ...nextPhotos[i],
              src,
              zoom: 1,
              offsetX: 0,
              offsetY: 0,
              rotation: 0,
            };
          });
          return {
            ...prev,
            [slotIndex]: { ...base, photos: nextPhotos },
          };
        });
        showToast(`Foto Strip #${slotIndex + 1} berhasil diperbarui.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'error');
      }
    },
    [design, showToast]
  );

  const handleBatchUploadPrintPhotos = useCallback(
    async (files: FileList, totalSlots: number) => {
      const perSlot = design.photoCount ?? 3;
      const maxFiles = Math.max(1, totalSlots) * perSlot;
      const picked = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, maxFiles);
      if (picked.length === 0) {
        showToast('Pilih file gambar (JPG, PNG, WebP).', 'error');
        return;
      }
      try {
        const results = await Promise.all(picked.map((f) => readImageFileOptimized(f)));
        let filledSlots = 0;
        setPrintSlotOverrides((prev) => {
          const next = { ...prev };
          for (let s = 0; s < totalSlots; s++) {
            const chunk = results.slice(s * perSlot, (s + 1) * perSlot);
            if (chunk.length === 0) break;
            const base = cloneDesign(design);
            const nextPhotos = [...base.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
            chunk.forEach((src, i) => {
              nextPhotos[i] = {
                ...nextPhotos[i],
                src,
                zoom: 1,
                offsetX: 0,
                offsetY: 0,
                rotation: 0,
              };
            });
            next[s] = { ...base, photos: nextPhotos };
            filledSlots++;
          }
          return next;
        });
        showToast(`${results.length} foto dimuat ke ${filledSlots} strip.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'error');
      }
    },
    [design, showToast]
  );

  const handleAssignPrintSlotProject = useCallback(
    (slotIndex: number, projectId: string) => {
      if (projectId === '__current__') {
        setPrintSlotOverrides((prev) => {
          const next = { ...prev };
          delete next[slotIndex];
          return next;
        });
        return;
      }
      if (projectId === '__custom__') return;
      const proj = projects.find((p) => p.id === projectId);
      if (!proj) return;
      setPrintSlotOverrides((prev) => ({
        ...prev,
        [slotIndex]: proj.design,
      }));
      showToast(`Strip #${slotIndex + 1} diisi proyek "${proj.name}".`, 'success');
    },
    [projects, showToast]
  );

  const handleAutoFillPrintSlotsFromProjects = useCallback(
    (totalSlots: number) => {
      const pool = [design, ...projects.map((p) => p.design)];
      const next: Record<number, StripDesign> = {};
      for (let i = 0; i < totalSlots; i++) {
        const picked = pool[i % pool.length];
        if (picked !== design) {
          next[i] = picked;
        }
      }
      setPrintSlotOverrides(next);
      showToast(`${totalSlots} slot diisi bergantian dari desain aktif & proyek tersimpan.`, 'success');
    },
    [design, projects, showToast]
  );

  const handleResetPrintSlot = useCallback(
    (slotIndex: number) => {
      setPrintSlotOverrides((prev) => {
        const next = { ...prev };
        delete next[slotIndex];
        return next;
      });
      showToast(`Strip #${slotIndex + 1} dikembalikan ke desain aktif.`);
    },
    [showToast]
  );

  const handleResetAllPrintSlots = useCallback(() => {
    setPrintSlotOverrides({});
    showToast('Semua strip dikembalikan ke desain aktif.');
  }, [showToast]);

  // Persist current mug draft automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MUG_KEY, JSON.stringify(mug));
    } catch {
      // ignore quota warnings during auto-draft
    }
  }, [mug]);

  // Custom Mug handlers
  const handleUploadMugPhoto = useCallback(
    async (slotIndex: number, file: File) => {
      try {
        const src = await readImageFileOptimized(file, 1600, 0.9);
        setMug((prev) => {
          const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
          nextPhotos[slotIndex] = {
            ...nextPhotos[slotIndex],
            src,
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
            rotation: 0,
          };
          return { ...prev, photos: nextPhotos };
        });
        showToast(`Foto mug #${slotIndex + 1} berhasil dimasukkan.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto mug.', 'error');
      }
    },
    [showToast]
  );

  const handleUploadMultipleMugPhotos = useCallback(
    async (files: FileList) => {
      const maxSlots = mug.layout === 'full' ? 1 : mug.layout === 'dual' ? 2 : 3;
      const picked = Array.from(files)
        .filter((f) => f.type.startsWith('image/'))
        .slice(0, maxSlots);
      if (picked.length === 0) {
        showToast('Pilih file gambar (JPG, PNG, WebP).', 'error');
        return;
      }
      try {
        const results = await Promise.all(picked.map((f) => readImageFileOptimized(f, 1600, 0.9)));
        setMug((prev) => {
          const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
          results.forEach((src, i) => {
            nextPhotos[i] = {
              ...nextPhotos[i],
              src,
              zoom: 1,
              offsetX: 0,
              offsetY: 0,
              rotation: 0,
            };
          });
          return { ...prev, photos: nextPhotos };
        });
        showToast(`${results.length} foto mug berhasil dimuat.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto mug.', 'error');
      }
    },
    [mug.layout, showToast]
  );

  const handleUploadMugBgImage = useCallback(
    async (file: File) => {
      try {
        const src = await readImageFileOptimized(file, 1600, 0.88);
        setMug((prev) => ({ ...prev, bgImage: src }));
        showToast('Gambar latar mug berhasil diterapkan.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat gambar latar.', 'error');
      }
    },
    [showToast]
  );

  const handleExportMugPng = useCallback(async () => {
    setIsExporting(true);
    try {
      const dataUrl = await exportMugWrapPng(
        mug,
        300,
        mug.layout === 'strip' ? design : undefined,
        mug.mirrorForSublimation
      );
      const mirrorSuffix = mug.mirrorForSublimation ? '-cermin' : '';
      downloadDataUrl(
        dataUrl,
        `${sanitizeFilename(mug.name)}-${mug.widthMm}x${mug.heightMm}mm${mirrorSuffix}.png`
      );
      showToast('Pola wrap mug PNG (300 DPI) berhasil diunduh.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengekspor pola mug.', 'error');
    } finally {
      setIsExporting(false);
    }
  }, [mug, design, showToast]);

  const handleResetMug = useCallback(() => {
    setConfirmState({
      open: true,
      title: 'Reset desain mug?',
      description: 'Semua foto, teks, dan warna pada kanvas Custom Mug akan dikembalikan ke setelan awal.',
      confirmLabel: 'Reset Mug',
      danger: true,
      onConfirm: () => {
        setMug(createDefaultMugDesign());
        setConfirmState(null);
        showToast('Desain mug dikembalikan ke setelan awal.');
      },
    });
  }, [showToast]);

  // Print handler
  const handlePrint = useCallback(async () => {
    setSelectedPhotoIndex(null);
    setSelectedStickerId(null);
    if (view === 'mug') {
      setIsExporting(true);
      try {
        const dataUrl = await exportMugWrapPng(
          mug,
          300,
          mug.layout === 'strip' ? design : undefined,
          mug.mirrorForSublimation
        );
        setMugPrintDataUrl(dataUrl);
        window.setTimeout(() => window.print(), 100);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal menyiapkan cetak mug.', 'error');
      } finally {
        setIsExporting(false);
      }
      return;
    }
    window.setTimeout(() => window.print(), 60);
  }, [view, mug, design, showToast]);

  // Upload handlers
  const handleUploadSinglePhoto = useCallback(
    async (index: number, file: File) => {
      try {
        const src = await readImageFileOptimized(file);
        commitDesign((prev) => {
          const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
          nextPhotos[index] = {
            ...nextPhotos[index],
            src,
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
            rotation: 0,
          };
          return { ...prev, photos: nextPhotos };
        });
        setSelectedPhotoIndex(index);
        setSelectedStickerId(null);
        showToast(`Foto ${index + 1} berhasil dimasukkan.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'error');
      }
    },
    [commitDesign, showToast]
  );

  const handleUploadMultiplePhotos = useCallback(
    async (files: FileList) => {
      const picked = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 3);
      if (picked.length === 0) {
        showToast('Pilih file gambar (JPG, PNG, WebP).', 'error');
        return;
      }
      try {
        const results = await Promise.all(picked.map((f) => readImageFileOptimized(f)));
        commitDesign((prev) => {
          const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
          results.forEach((src, i) => {
            nextPhotos[i] = {
              ...nextPhotos[i],
              src,
              zoom: 1,
              offsetX: 0,
              offsetY: 0,
              rotation: 0,
            };
          });
          return { ...prev, photos: nextPhotos };
        });
        showToast(`${results.length} foto berhasil dimuat.`, 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat foto.', 'error');
      }
    },
    [commitDesign, showToast]
  );

  const handleClearPhoto = useCallback(
    (index: number) => {
      commitDesign((prev) => {
        const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
        nextPhotos[index] = {
          id: index,
          src: '',
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          filter: 'normal',
        };
        return { ...prev, photos: nextPhotos };
      });
    },
    [commitDesign]
  );

  const handleSwapPhotos = useCallback(
    (a: number, b: number) => {
      commitDesign((prev) => {
        const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
        const temp = nextPhotos[a];
        nextPhotos[a] = { ...nextPhotos[b], id: a };
        nextPhotos[b] = { ...temp, id: b };
        return { ...prev, photos: nextPhotos };
      });
      showToast(`Posisi Foto ${a + 1} dan ${b + 1} ditukar.`);
    },
    [commitDesign, showToast]
  );

  const handleSelectTheme = useCallback(
    (themeId: string) => {
      const preset = THEME_PRESETS.find((t) => t.id === themeId);
      if (!preset) return;
      commitDesign((prev) => ({
        ...prev,
        themeId: preset.id,
        ornament: preset.ornament,
        captionColor: preset.colors.captionColor,
        colors: {
          ...prev.colors,
          border: preset.colors.border,
          bg: preset.colors.bg,
          photoBorder: preset.colors.photoBorder,
          checker1: preset.colors.checker1,
          checker2: preset.colors.checker2,
          bar: preset.colors.bar,
        },
      }));
    },
    [commitDesign]
  );

  const handleColorChange = useCallback(
    <K extends keyof StripColors>(key: K, value: StripColors[K]) => {
      commitDesign(
        (prev) => ({
          ...prev,
          themeId: 'custom',
          colors: { ...prev.colors, [key]: value },
        }),
        false
      );
    },
    [commitDesign]
  );

  const handleUploadThemeImage = useCallback(
    async (file: File) => {
      try {
        const src = await readImageFileOptimized(file, 1400, 0.88);
        commitDesign((prev) => ({
          ...prev,
          themeId: 'custom',
          bgImage: src,
          bgImageFit: prev.bgImageFit ?? 'cover',
          bgImageOpacity: prev.bgImageOpacity ?? 1,
          bgImageTarget: prev.bgImageTarget ?? 'full',
        }));
        showToast('Gambar tema kustom berhasil diterapkan.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat gambar tema.', 'error');
      }
    },
    [commitDesign, showToast]
  );

  const handleClearThemeImage = useCallback(() => {
    commitDesign((prev) => ({
      ...prev,
      bgImage: '',
    }));
    showToast('Gambar tema kustom dihapus.');
  }, [commitDesign, showToast]);

  const handleUploadSticker = useCallback(
    async (file: File) => {
      try {
        const src = await readImageFileOptimized(file, 800, 0.9);
        const newSticker: StickerItem = {
          id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          src,
          left: 36,
          top: 42,
          sizePct: 28,
          rotation: 0,
          opacity: 1,
        };
        commitDesign((prev) => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
        setSelectedStickerId(newSticker.id);
        setSelectedPhotoIndex(null);
        showToast('Stiker gambar ditambahkan. Geser untuk mengatur posisi.', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Gagal memuat stiker.', 'error');
      }
    },
    [commitDesign, showToast]
  );

  const handleAddEmojiSticker = useCallback(
    (emoji: string) => {
      const newSticker: StickerItem = {
        id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'emoji',
        src: emoji,
        left: 38,
        top: 42,
        sizePct: 24,
        rotation: 0,
        opacity: 1,
      };
      commitDesign((prev) => ({ ...prev, stickers: [...prev.stickers, newSticker] }));
      setSelectedStickerId(newSticker.id);
      setSelectedPhotoIndex(null);
    },
    [commitDesign]
  );

  const handleMoveSticker = useCallback(
    (id: string, left: number, top: number) => {
      if (!stickerDragSnapshotRef.current) {
        stickerDragSnapshotRef.current = cloneDesign(design);
      }
      setDesign((prev) => ({
        ...prev,
        stickers: prev.stickers.map((s) => (s.id === id ? { ...s, left, top } : s)),
      }));
    },
    [design]
  );

  const handleMoveStickerEnd = useCallback(() => {
    if (stickerDragSnapshotRef.current) {
      const snapshot = stickerDragSnapshotRef.current;
      stickerDragSnapshotRef.current = null;
      setHistoryPast((past) => [...past.slice(-29), snapshot]);
      setHistoryFuture([]);
    }
  }, []);

  const handleDeleteSticker = useCallback(
    (id: string) => {
      commitDesign((prev) => ({
        ...prev,
        stickers: prev.stickers.filter((s) => s.id !== id),
      }));
      setSelectedStickerId((cur) => (cur === id ? null : cur));
    },
    [commitDesign]
  );

  const handleDuplicateSticker = useCallback(
    (id: string) => {
      commitDesign((prev) => {
        const target = prev.stickers.find((s) => s.id === id);
        if (!target) return prev;
        const copy: StickerItem = {
          ...target,
          id: `stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          left: Math.min(80, target.left + 8),
          top: Math.min(86, target.top + 6),
        };
        setSelectedStickerId(copy.id);
        return { ...prev, stickers: [...prev.stickers, copy] };
      });
    },
    [commitDesign]
  );

  const handleReorderSticker = useCallback(
    (id: string, direction: 'up' | 'down') => {
      commitDesign((prev) => {
        const idx = prev.stickers.findIndex((s) => s.id === id);
        if (idx === -1) return prev;
        const target = direction === 'up' ? idx + 1 : idx - 1;
        if (target < 0 || target >= prev.stickers.length) return prev;
        const next = [...prev.stickers];
        [next[idx], next[target]] = [next[target], next[idx]];
        return { ...prev, stickers: next };
      });
    },
    [commitDesign]
  );

  // Project JSON Export & Import
  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, `${sanitizeFilename(design.name)}.json`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('File proyek (.json) berhasil diekspor.', 'success');
  }, [design, showToast]);

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result || '{}')) as Partial<StripDesign>;
          const base = createDefaultDesign();
          const imported: StripDesign = {
            ...base,
            ...parsed,
            colors: { ...base.colors, ...(parsed.colors ?? {}) },
            photos:
              Array.isArray(parsed.photos) && parsed.photos.length === 3
                ? ([
                    { ...base.photos[0], ...parsed.photos[0], id: 0 },
                    { ...base.photos[1], ...parsed.photos[1], id: 1 },
                    { ...base.photos[2], ...parsed.photos[2], id: 2 },
                  ] as [PhotoSlot, PhotoSlot, PhotoSlot])
                : base.photos,
            stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
          };
          commitDesign(() => imported);
          setActiveProjectId(null);
          setView('editor');
          showToast('Proyek (.json) berhasil dibuka.', 'success');
        } catch {
          showToast('File proyek (.json) tidak valid.', 'error');
        }
      };
      reader.readAsText(file);
    },
    [commitDesign, showToast]
  );

  // Windows Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveProject();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
        return;
      }
      if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (!isTyping && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!isTyping && selectedStickerId) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          handleDeleteSticker(selectedStickerId);
        } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          const step = e.shiftKey ? 5 : 1;
          setDesign((prev) => ({
            ...prev,
            stickers: prev.stickers.map((s) => {
              if (s.id !== selectedStickerId) return s;
              return {
                ...s,
                left:
                  e.key === 'ArrowLeft'
                    ? Math.max(-10, s.left - step)
                    : e.key === 'ArrowRight'
                    ? Math.min(95, s.left + step)
                    : s.left,
                top:
                  e.key === 'ArrowUp'
                    ? Math.max(-5, s.top - step)
                    : e.key === 'ArrowDown'
                    ? Math.min(96, s.top + step)
                    : s.top,
              };
            }),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDeleteSticker,
    handlePrint,
    handleRedo,
    handleSaveProject,
    handleUndo,
    selectedStickerId,
  ]);

  const selectedSticker = useMemo(
    () => design.stickers.find((s) => s.id === selectedStickerId) ?? null,
    [design.stickers, selectedStickerId]
  );

  const printGrid = useMemo(
    () => computePrintGrid(design, printSettings),
    [design, printSettings]
  );

  const canvasStripWidthPx = design.widthMm * CSS_PX_PER_MM * zoomScale;

  // Dynamic @page size matching active print paper mode (A4 landscape for Custom Mug sublimation)
  const dynamicPageCss =
    view === 'mug'
      ? `@media print { @page { size: 297mm 210mm; margin: 0; } }`
      : `@media print { @page { size: ${printGrid.paper.widthMm}mm ${printGrid.paper.heightMm}mm; margin: 0; } }`;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F3F5F8] text-slate-900 dark:bg-[#0F141B] dark:text-slate-100">
      <style>{dynamicPageCss}</style>

      {/* Hidden single photo replacement picker */}
      <input
        ref={hiddenPhotoReplaceRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleUploadSinglePhoto(replacingSlotRef.current, file);
            e.target.value = '';
          }
        }}
      />

      {/* Top Bar — 3-Zone Contract */}
      <header className="no-print flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-5 dark:border-slate-800 dark:bg-[#161D27]">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => setView('editor')}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          Custom Foto Strip
        </button>

        {/* Zone 2: Clean Text Nav Links */}
        <nav className="flex items-center gap-6 text-sm font-medium">
          {(
            [
              { id: 'editor', label: 'Desain' },
              { id: 'mug', label: 'Custom Mug' },
              { id: 'print', label: 'Tata Cetak' },
              { id: 'projects', label: 'Proyek' },
            ] as const
          ).map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'font-semibold text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute right-0 -bottom-[17px] left-0 h-[2px] bg-blue-600 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={isExporting}
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            {view === 'mug' ? 'Cetak Mug' : 'Cetak Strip'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {view === 'editor' && (
        <main className="no-print flex flex-1 min-h-0 flex-col lg:flex-row">
          <LeftEditorPanel
            design={design}
            activeTab={editorTab}
            selectedPhotoIndex={selectedPhotoIndex}
            onTabChange={setEditorTab}
            onUploadMultiplePhotos={handleUploadMultiplePhotos}
            onUploadSinglePhoto={handleUploadSinglePhoto}
            onSelectPhoto={(idx) => {
              setSelectedPhotoIndex(idx);
              setSelectedStickerId(null);
            }}
            onSwapPhotos={handleSwapPhotos}
            onClearPhoto={handleClearPhoto}
            onClearAllPhotos={() => {
              commitDesign((prev) => ({
                ...prev,
                photos: [
                  { id: 0, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
                  { id: 1, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
                  { id: 2, src: '', zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, filter: 'normal' },
                ],
              }));
              showToast('Semua foto telah dihapus.');
            }}
            onSelectTheme={handleSelectTheme}
            onColorChange={handleColorChange}
            onSidePatternChange={(pattern: SidePattern) =>
              commitDesign((prev) => ({ ...prev, sidePattern: pattern }))
            }
            onUploadThemeImage={handleUploadThemeImage}
            onUpdateThemeImage={(patch) =>
              commitDesign((prev) => ({ ...prev, ...patch }), false)
            }
            onClearThemeImage={handleClearThemeImage}
            onSizeChange={(widthMm, heightMm, shape, photoCount) => {
              const nextShape: StripShape = shape ?? design.shape ?? 'rect';
              const nextCount: PhotoCount = photoCount ?? design.photoCount ?? 3;
              commitDesign((prev) => ({
                ...prev,
                widthMm,
                heightMm: nextShape === 'circle' ? widthMm : heightMm,
                shape: nextShape,
                photoCount: nextCount,
              }));
              if (nextCount === 1 && selectedPhotoIndex !== null && selectedPhotoIndex > 0) {
                setSelectedPhotoIndex(0);
              }
              fitZoom(widthMm, nextShape === 'circle' ? widthMm : heightMm);
            }}
            customSizePresets={customSizePresets}
            onAddSizePreset={(presetInput) => {
              const newPreset: StripSizePreset = {
                ...presetInput,
                id: `size_${Date.now()}`,
                isCustom: true,
              };
              const next = [...customSizePresets, newPreset];
              setCustomSizePresets(next);
              try {
                localStorage.setItem(STORAGE_SIZE_PRESETS_KEY, JSON.stringify(next));
              } catch {
                // ignore quota errors
              }
              showToast(`Preset "${newPreset.label}" ditambahkan.`, 'success');
            }}
            onDeleteSizePreset={(id) => {
              const next = customSizePresets.filter((p) => p.id !== id);
              setCustomSizePresets(next);
              try {
                localStorage.setItem(STORAGE_SIZE_PRESETS_KEY, JSON.stringify(next));
              } catch {
                // ignore quota errors
              }
              showToast('Preset ukuran dihapus.');
            }}
            onOrnamentChange={(ornament) => commitDesign((prev) => ({ ...prev, ornament }))}
            onOrnamentSizeChange={(ornamentSize: OrnamentSizeValue) =>
              commitDesign((prev) => ({ ...prev, ornamentSize }))
            }
            onUploadSticker={handleUploadSticker}
            onAddEmojiSticker={handleAddEmojiSticker}
            onClearStickers={() => {
              commitDesign((prev) => ({ ...prev, stickers: [] }));
              setSelectedStickerId(null);
              showToast('Semua stiker tambahan dihapus.');
            }}
            onCaptionChange={(patch) => commitDesign((prev) => ({ ...prev, ...patch }), false)}
            onRequestReset={() =>
              setConfirmState({
                open: true,
                title: 'Reset seluruh desain?',
                description:
                  'Semua foto, stiker, dan penyesuaian warna pada kanvas aktif akan dikembalikan ke tema awal Cinema Love.',
                confirmLabel: 'Reset Desain',
                danger: true,
                onConfirm: () => {
                  commitDesign(() => createDefaultDesign());
                  setSelectedPhotoIndex(null);
                  setSelectedStickerId(null);
                  setActiveProjectId(null);
                  setConfirmState(null);
                  showToast('Desain dikembalikan ke setelan awal.');
                },
              })
            }
          />

          {/* Center Studio Canvas */}
          <section className="flex flex-1 min-w-0 min-h-0 flex-col">
            {/* Compact Studio Toolbar */}
            <div className="flex items-center justify-between gap-3 overflow-x-auto border-b border-slate-200 bg-white/90 px-4 py-2 dark:border-slate-800 dark:bg-[#161D27]/90">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={historyPast.length === 0}
                  onClick={handleUndo}
                  title="Undo (Ctrl+Z)"
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={historyFuture.length === 0}
                  onClick={handleRedo}
                  title="Redo (Ctrl+Y)"
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Redo2 className="h-4 w-4" />
                </button>
                <div className="mx-2 h-4 w-px bg-slate-200 dark:bg-slate-700" />
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {formatStripDimension(design.widthMm, design.heightMm, design.shape ?? 'rect')}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoomScale((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  title="Perkecil"
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-12 text-center font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomScale((z) => Math.min(5, Number((z + 0.25).toFixed(2))))}
                  title="Perbesar"
                  className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fitZoom()}
                  className="ml-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Pas
                </button>
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  1:1
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan
                </button>
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportSinglePng}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isExporting ? 'Mengekspor...' : 'Unduh PNG'}
                </button>
              </div>
            </div>

            {/* Interactive Canvas Viewport */}
            <div
              className="studio-grid flex flex-1 items-center justify-center overflow-auto p-6 lg:p-10"
              onClick={() => {
                setSelectedPhotoIndex(null);
                setSelectedStickerId(null);
              }}
            >
              <div
                className={`shadow-2xl ring-1 ring-slate-900/10 dark:ring-white/10 ${
                  (design.shape ?? 'rect') === 'circle' ? 'rounded-full' : ''
                }`}
              >
                <PhotoStripView
                  design={design}
                  widthPx={canvasStripWidthPx}
                  interactive
                  selectedPhotoIndex={selectedPhotoIndex}
                  selectedStickerId={selectedStickerId}
                  onSelectPhoto={(index) => {
                    setSelectedPhotoIndex(index);
                    setSelectedStickerId(null);
                    if (!design.photos[index].src) {
                      replacingSlotRef.current = index;
                      hiddenPhotoReplaceRef.current?.click();
                    }
                  }}
                  onPhotoDrop={handleUploadSinglePhoto}
                  onSelectSticker={(id) => {
                    setSelectedStickerId(id);
                    if (id) setSelectedPhotoIndex(null);
                  }}
                  onMoveSticker={handleMoveSticker}
                  onMoveStickerEnd={handleMoveStickerEnd}
                />
              </div>
            </div>
          </section>

          <RightInspectorPanel
            design={design}
            selectedPhotoIndex={selectedPhotoIndex}
            selectedSticker={selectedSticker}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((d) => !d)}
            onUpdatePhoto={(index, patch) =>
              commitDesign((prev) => {
                const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                nextPhotos[index] = { ...nextPhotos[index], ...patch };
                return { ...prev, photos: nextPhotos };
              }, false)
            }
            onResetPhotoAdjust={(index) =>
              commitDesign((prev) => {
                const nextPhotos = [...prev.photos] as [PhotoSlot, PhotoSlot, PhotoSlot];
                nextPhotos[index] = {
                  ...nextPhotos[index],
                  zoom: 1,
                  offsetX: 0,
                  offsetY: 0,
                  rotation: 0,
                  filter: 'normal',
                };
                return { ...prev, photos: nextPhotos };
              })
            }
            onReplacePhoto={(index) => {
              replacingSlotRef.current = index;
              hiddenPhotoReplaceRef.current?.click();
            }}
            onClearPhoto={handleClearPhoto}
            onUpdateSticker={(id, patch) =>
              commitDesign(
                (prev) => ({
                  ...prev,
                  stickers: prev.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
                }),
                false
              )
            }
            onDuplicateSticker={handleDuplicateSticker}
            onReorderSticker={handleReorderSticker}
            onDeleteSticker={handleDeleteSticker}
            onRenameDesign={(name) => setDesign((prev) => ({ ...prev, name }))}
            onInstalled={() => showToast('Custom Foto Strip berhasil dipasang di Windows!', 'success')}
          />
        </main>
      )}

      {view === 'mug' && (
        <MugStudioView
          mug={mug}
          stripDesign={design}
          isExporting={isExporting}
          onChange={setMug}
          onUploadPhoto={handleUploadMugPhoto}
          onUploadMultiplePhotos={handleUploadMultipleMugPhotos}
          onUploadBgImage={handleUploadMugBgImage}
          onExportPng={handleExportMugPng}
          onReset={handleResetMug}
        />
      )}

      {view === 'print' && (
        <PrintLayoutView
          design={design}
          projects={projects}
          settings={printSettings}
          slotOverrides={printSlotOverrides}
          isExporting={isExporting}
          onChange={(patch) => setPrintSettings((prev) => ({ ...prev, ...patch }))}
          onUploadSlotPhotos={handleUploadPrintSlotPhotos}
          onBatchUploadPhotos={handleBatchUploadPrintPhotos}
          onAssignSlotProject={handleAssignPrintSlotProject}
          onAutoFillFromProjects={handleAutoFillPrintSlotsFromProjects}
          onResetSlot={handleResetPrintSlot}
          onResetAllSlots={handleResetAllPrintSlots}
          onPrint={handlePrint}
          onExportSheet={handleExportSheetPng}
        />
      )}

      {view === 'projects' && (
        <ProjectsView
          currentDesign={design}
          projects={projects}
          onSaveCurrent={handleSaveProject}
          onOpenProject={(proj) => {
            commitDesign(() => cloneDesign(proj.design));
            setActiveProjectId(proj.id);
            setSelectedPhotoIndex(null);
            setSelectedStickerId(null);
            setView('editor');
            showToast(`Proyek "${proj.name}" dibuka.`, 'success');
          }}
          onDuplicateProject={(proj) => {
            const copy: SavedProject = {
              id: `proj_${Date.now()}`,
              name: `${proj.name} (Salinan)`,
              updatedAt: new Date().toISOString(),
              design: cloneDesign(proj.design),
            };
            const next = [copy, ...projects];
            try {
              localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
              setProjects(next);
              showToast('Proyek berhasil diduplikat.', 'success');
            } catch {
              showToast('Penyimpanan penuh. Tidak dapat menduplikat.', 'error');
            }
          }}
          onDeleteProject={(proj) =>
            setConfirmState({
              open: true,
              title: `Hapus proyek "${proj.name}"?`,
              description: 'Proyek yang dihapus tidak dapat dipulihkan dari penyimpanan lokal.',
              confirmLabel: 'Hapus',
              danger: true,
              onConfirm: () => {
                const next = projects.filter((p) => p.id !== proj.id);
                localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
                setProjects(next);
                if (activeProjectId === proj.id) setActiveProjectId(null);
                setConfirmState(null);
                showToast('Proyek dihapus.');
              },
            })
          }
          onNewProject={() => {
            commitDesign(() => createDefaultDesign());
            setActiveProjectId(null);
            setView('editor');
            showToast('Kanvas desain baru siap digunakan.');
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />
      )}

      {/* Exact Physical Print Layer */}
      {view === 'mug' ? (
        <div
          className="print-only hidden items-center justify-center"
          style={{
            width: '297mm',
            height: '210mm',
            backgroundColor: '#ffffff',
            overflow: 'hidden',
          }}
        >
          {mugPrintDataUrl && (
            <div
              style={{
                width: `${mug.widthMm}mm`,
                height: `${mug.heightMm}mm`,
                padding: '1.2mm',
                boxSizing: 'content-box',
                border: '0.25mm dashed rgba(100, 116, 139, 0.7)',
              }}
            >
              <img
                src={mugPrintDataUrl}
                alt="Pola cetak wrap mug"
                style={{
                  width: `${mug.widthMm}mm`,
                  height: `${mug.heightMm}mm`,
                  display: 'block',
                  objectFit: 'fill',
                }}
              />
            </div>
          )}
        </div>
      ) : (
        <div
          className="print-only hidden"
          style={{
            position: 'relative',
            width: `${printGrid.paper.widthMm}mm`,
            height: `${printGrid.paper.heightMm}mm`,
            backgroundColor: '#ffffff',
            overflow: 'hidden',
          }}
        >
          {Array.from({ length: printGrid.actualCopies }).map((_, i) => {
            const col = i % printGrid.cols;
            const row = Math.floor(i / printGrid.cols);
            const leftMm = printGrid.marginX + col * (design.widthMm + printGrid.gap);
            const topMm = printGrid.marginY + row * (design.heightMm + printGrid.gap);
            const isCustomSlot =
              printSettings.slotMode === 'custom' && printSettings.paper !== 'single';
            const rawOverride = isCustomSlot ? printSlotOverrides[i] : undefined;
            const effectiveDesign: StripDesign = rawOverride
              ? {
                  ...rawOverride,
                  widthMm: design.widthMm,
                  heightMm: design.heightMm,
                  shape: design.shape,
                }
              : design;
            return (
              <div
                key={i}
                className="print-strip-item"
                style={{
                  position: 'absolute',
                  left: `${leftMm}mm`,
                  top: `${topMm}mm`,
                  padding:
                    printSettings.showCutMarks && printSettings.paper !== 'single' ? '1.2mm' : 0,
                  margin:
                    printSettings.showCutMarks && printSettings.paper !== 'single' ? '-1.2mm' : 0,
                  borderRadius: (design.shape ?? 'rect') === 'circle' ? '50%' : undefined,
                  border:
                    printSettings.showCutMarks && printSettings.paper !== 'single'
                      ? '0.2mm dashed rgba(100, 116, 139, 0.6)'
                      : 'none',
                }}
              >
                <PhotoStripView
                  design={effectiveDesign}
                  widthPx={design.widthMm * CSS_PX_PER_MM}
                  showEmptyHint={false}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="no-print fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Mode Offline — Data tersimpan di perangkat</span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`no-print fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
            toast.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
              : toast.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200'
              : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
          }`}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <Info className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmState && (
        <ConfirmModal
          open={confirmState.open}
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          danger={confirmState.danger}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
