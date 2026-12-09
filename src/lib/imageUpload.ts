/**
 * Client-Side Image Normalization & Compression for Hotel Photo Uploads
 * - Scales high-resolution camera/phone images down to max 1600px width/height
 * - Converts/compresses to compact JPEG (< 1.5 MB) so uploads never hit 3 MB / Vercel 4.5 MB limits
 * - Server still runs magic-byte validation + binary EXIF/GPS stripping cleanly
 */

export async function prepareBrowserImageForUpload(file: File): Promise<string> {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error(`"${file.name}" is larger than 15 MB. Please choose a smaller image.`);
  }

  // Fallback helper for raw data URL when file is already a compact JPEG/PNG/WebP
  const readAsDataUrl = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.readAsDataURL(file);
    });

  // Try canvas resize/compression so large iPhone/Mac/DSLR photos & screenshots upload reliably
  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const maxDim = 1600;
      let targetW = img.naturalWidth || img.width;
      let targetH = img.naturalHeight || img.height;
      if (targetW > maxDim || targetH > maxDim) {
        if (targetW >= targetH) {
          targetH = Math.round((targetH * maxDim) / targetW);
          targetW = maxDim;
        } else {
          targetW = Math.round((targetW * maxDim) / targetH);
          targetH = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, targetW);
      canvas.height = Math.max(1, targetH);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        if (compressed.startsWith('data:image/jpeg;base64,') && compressed.length < 3_500_000) {
          return compressed;
        }
        const smaller = canvas.toDataURL('image/jpeg', 0.68);
        if (smaller.startsWith('data:image/jpeg;base64,')) {
          return smaller;
        }
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // Canvas decode failed (e.g., non-standard environment); fall back below if raw file fits
  }

  const rawType = (file.type || '').toLowerCase();
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(rawType)) {
    throw new Error('Unsupported format. Please upload a JPEG, PNG, or WebP photo.');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds 3 MB and could not be resized in this browser.`);
  }
  return readAsDataUrl();
}
