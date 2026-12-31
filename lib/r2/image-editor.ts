export type CropAspectPreset = "1:1" | "4:5" | "16:9" | "free";

export type MaxDimensionPreset = 1920 | 1280 | 800 | 512;

export const MAX_DIMENSION_PRESETS: readonly MaxDimensionPreset[] = [
  1920, 1280, 800, 512,
] as const;

export const ASPECT_PRESET_OPTIONS: readonly {
  key: CropAspectPreset;
  label: string;
  ratio: number | null;
}[] = [
  { key: "1:1", label: "1:1", ratio: 1 },
  { key: "4:5", label: "4:5", ratio: 4 / 5 },
  { key: "16:9", label: "16:9", ratio: 16 / 9 },
  { key: "free", label: "Original", ratio: null },
] as const;

export function getAspectRatioValue(
  preset: CropAspectPreset,
  naturalWidth: number,
  naturalHeight: number
): number {
  if (preset === "1:1") return 1;
  if (preset === "4:5") return 4 / 5;
  if (preset === "16:9") return 16 / 9;
  if (naturalWidth > 0 && naturalHeight > 0) {
    return naturalWidth / naturalHeight;
  }
  return 1;
}

export interface CroppedImageResult {
  blob: Blob;
  mimeType: "image/webp" | "image/jpeg";
  width: number;
  height: number;
}

export interface RenderCroppedParams {
  image: HTMLImageElement;
  aspect: CropAspectPreset;
  /** Zoom factor >= 1 (1 = cover crop frame tightly). */
  zoom: number;
  /** Normalized pan offset in [-1, 1] relative to available slack. */
  panX: number;
  panY: number;
  /** WebP/JPEG encoding quality in [0.15, 1]. */
  quality: number;
  /** Maximum longest-edge pixel size without upscaling. */
  maxDimension: MaxDimensionPreset | number;
}

/**
 * Computes the exact source crop rectangle in natural image pixels
 * matching the CSS cover + pan + zoom preview stage.
 */
export function computeSourceCropRect(params: {
  naturalWidth: number;
  naturalHeight: number;
  aspect: number;
  zoom: number;
  panX: number;
  panY: number;
}): { sx: number; sy: number; sw: number; sh: number } {
  const { naturalWidth, naturalHeight, aspect, zoom, panX, panY } = params;
  const safeZoom = Math.max(1, zoom);
  const natAspect = naturalWidth / Math.max(1, naturalHeight);

  let baseW: number;
  let baseH: number;
  if (natAspect > aspect) {
    // Image is wider than crop box — full height fits, sides can pan
    baseH = naturalHeight;
    baseW = baseH * aspect;
  } else {
    // Image is taller than crop box — full width fits, top/bottom can pan
    baseW = naturalWidth;
    baseH = baseW / aspect;
  }

  const sw = Math.max(1, baseW / safeZoom);
  const sh = Math.max(1, baseH / safeZoom);
  const maxOffsetX = Math.max(0, (naturalWidth - sw) / 2);
  const maxOffsetY = Math.max(0, (naturalHeight - sh) / 2);

  const clampedPanX = Math.max(-1, Math.min(1, panX));
  const clampedPanY = Math.max(-1, Math.min(1, panY));

  const cx = naturalWidth / 2 - clampedPanX * maxOffsetX;
  const cy = naturalHeight / 2 - clampedPanY * maxOffsetY;

  const sx = Math.max(0, Math.min(naturalWidth - sw, cx - sw / 2));
  const sy = Math.max(0, Math.min(naturalHeight - sh, cy - sh / 2));

  return { sx, sy, sw, sh };
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: "image/webp" | "image/jpeg",
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function renderCroppedWebpBlob(
  params: RenderCroppedParams
): Promise<CroppedImageResult> {
  const { image, aspect, zoom, panX, panY, quality, maxDimension } = params;
  const natW = image.naturalWidth || 1;
  const natH = image.naturalHeight || 1;
  const targetAspect = getAspectRatioValue(aspect, natW, natH);

  const { sx, sy, sw, sh } = computeSourceCropRect({
    naturalWidth: natW,
    naturalHeight: natH,
    aspect: targetAspect,
    zoom,
    panX,
    panY,
  });

  let outW = Math.round(sw);
  let outH = Math.round(sh);
  if (outW > maxDimension || outH > maxDimension) {
    const scale = Math.min(maxDimension / outW, maxDimension / outH);
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize canvas editor.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outW, outH);

  const safeQuality = Math.max(0.15, Math.min(1, quality));
  const webpBlob = await encodeCanvas(canvas, "image/webp", safeQuality);
  if (webpBlob) {
    return {
      blob: webpBlob,
      mimeType: "image/webp",
      width: outW,
      height: outH,
    };
  }

  const jpegBlob = await encodeCanvas(canvas, "image/jpeg", safeQuality);
  if (jpegBlob) {
    return {
      blob: jpegBlob,
      mimeType: "image/jpeg",
      width: outW,
      height: outH,
    };
  }

  throw new Error("Failed to encode image.");
}

export async function autoFitImageToLimit(params: {
  image: HTMLImageElement;
  aspect: CropAspectPreset;
  zoom: number;
  panX: number;
  panY: number;
  maxBytes: number;
  initialQuality: number;
  initialMaxDimension: MaxDimensionPreset;
}): Promise<
  CroppedImageResult & {
    quality: number;
    maxDimension: MaxDimensionPreset;
    fitsLimit: boolean;
  }
> {
  const {
    image,
    aspect,
    zoom,
    panX,
    panY,
    maxBytes,
    initialQuality,
    initialMaxDimension,
  } = params;

  const qualitySteps = [
    Math.min(0.84, initialQuality),
    0.72,
    0.6,
    0.48,
    0.36,
    0.26,
    0.18,
  ].filter((q, idx, arr) => q >= 0.15 && arr.indexOf(q) === idx);

  const dimSteps = MAX_DIMENSION_PRESETS.filter(
    (d) => d <= initialMaxDimension
  );
  if (dimSteps.length === 0) dimSteps.push(512);

  let lastResult: CroppedImageResult | null = null;
  let lastQ = initialQuality;
  let lastD: MaxDimensionPreset = initialMaxDimension;

  for (const dim of dimSteps) {
    for (const q of qualitySteps) {
      const rendered = await renderCroppedWebpBlob({
        image,
        aspect,
        zoom,
        panX,
        panY,
        quality: q,
        maxDimension: dim,
      });
      lastResult = rendered;
      lastQ = q;
      lastD = dim;
      if (rendered.blob.size <= maxBytes) {
        return { ...rendered, quality: q, maxDimension: dim, fitsLimit: true };
      }
    }
  }

  if (!lastResult) {
    throw new Error("Failed to compress image.");
  }

  return {
    ...lastResult,
    quality: lastQ,
    maxDimension: lastD,
    fitsLimit: lastResult.blob.size <= maxBytes,
  };
}
