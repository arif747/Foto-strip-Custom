/**
 * Reads an image file and optionally downscales extremely large images (>1600px)
 * so they print crisply at 300+ DPI without overflowing browser localStorage.
 */
export function readImageFileOptimized(file: File, maxDimension = 1600, quality = 0.88): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Format file harus berupa gambar (JPG, PNG, WebP, atau GIF).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (!dataUrl) {
        reject(new Error('File gambar kosong atau rusak.'));
        return;
      }

      // Preserve transparency for PNG/SVG/WebP stickers or small files
      const keepOriginal =
        file.type === 'image/svg+xml' ||
        file.type === 'image/gif' ||
        file.size <= 320 * 1024;

      if (keepOriginal) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const largest = Math.max(img.naturalWidth, img.naturalHeight);
        if (largest <= maxDimension && file.size <= 700 * 1024) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxDimension / largest);
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
        resolve(outType === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function formatIndonesianDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function sanitizeFilename(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom-foto-strip';
}
