"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  emitCrudParticles,
  snapshotElementCenter,
} from "@/components/ui/CrudParticles";
import { formatBytes } from "@/lib/r2/config";
import {
  ASPECT_PRESET_OPTIONS,
  autoFitImageToLimit,
  getAspectRatioValue,
  MAX_DIMENSION_PRESETS,
  renderCroppedWebpBlob,
  type CropAspectPreset,
  type CroppedImageResult,
  type MaxDimensionPreset,
} from "@/lib/r2/image-editor";
import { MOTION_EASINGS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";
import { Win10Spinner } from "./CmsLoadingIndicator";

export interface ImageEditorConfirmPayload extends CroppedImageResult {
  fileName: string;
}

interface ImageCropCompressModalProps {
  open: boolean;
  file: File | null;
  maxBytes: number;
  defaultAspect?: CropAspectPreset;
  onCancel: () => void;
  onConfirm: (payload: ImageEditorConfirmPayload) => void;
}

export function ImageCropCompressModal({
  open,
  file,
  maxBytes,
  defaultAspect = "1:1",
  onCancel,
  onConfirm,
}: ImageCropCompressModalProps) {
  const { prefersReducedMotion } = useMotionPrefs();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
  }>({ active: false, startX: 0, startY: 0, originPanX: 0, originPanY: 0 });

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [aspect, setAspect] = useState<CropAspectPreset>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [quality, setQuality] = useState(0.84);
  const [maxDimension, setMaxDimension] = useState<MaxDimensionPreset>(1280);
  const [isDragging, setIsDragging] = useState(false);

  const [encoding, setEncoding] = useState(false);
  const [autoFitting, setAutoFitting] = useState(false);
  const [encoded, setEncoded] = useState<CroppedImageResult | null>(null);
  const [encodeError, setEncodeError] = useState<string | null>(null);

  // Load object URL and reset controls when modal opens with a new file
  useEffect(() => {
    if (!open || !file) {
      imageRef.current = null;
      return;
    }

    const url = URL.createObjectURL(file);
    const frame = window.requestAnimationFrame(() => {
      setSourceUrl(url);
      setAspect(defaultAspect);
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setQuality(file.size > maxBytes ? 0.72 : 0.84);
      setMaxDimension(file.size > maxBytes ? 1280 : 1920);
      setEncoded(null);
      setEncodeError(null);
    });

    const img = new window.Image();
    img.onload = () => {
      imageRef.current = img;
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      setEncodeError("Could not read this image file.");
    };
    img.src = url;

    return () => {
      window.cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [open, file, defaultAspect, maxBytes]);

  // Body scroll lock & Escape handler
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onCancel]);

  // Debounced live Canvas re-encoding so Original vs Post size updates smoothly
  useEffect(() => {
    if (!open || !imageRef.current || naturalSize.width === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setEncoding(true);
      setEncodeError(null);
      renderCroppedWebpBlob({
        image: imageRef.current as HTMLImageElement,
        aspect,
        zoom,
        panX: pan.x,
        panY: pan.y,
        quality,
        maxDimension,
      })
        .then((res) => {
          if (!cancelled) setEncoded(res);
        })
        .catch(() => {
          if (!cancelled) setEncodeError("Could not optimize preview.");
        })
        .finally(() => {
          if (!cancelled) setEncoding(false);
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, naturalSize.width, aspect, zoom, pan.x, pan.y, quality, maxDimension]);

  const currentAspectValue = useMemo(
    () => getAspectRatioValue(aspect, naturalSize.width, naturalSize.height),
    [aspect, naturalSize.width, naturalSize.height]
  );

  // Compute CSS transform so preview matches the exact Canvas crop rectangle
  const previewStyle = useMemo(() => {
    const natW = naturalSize.width || 1;
    const natH = naturalSize.height || 1;
    const natAspect = natW / natH;
    const coverScale =
      natAspect > currentAspectValue
        ? natAspect / currentAspectValue
        : currentAspectValue / natAspect;
    const totalW = natAspect > currentAspectValue ? coverScale * zoom * 100 : zoom * 100;
    const totalH = natAspect > currentAspectValue ? zoom * 100 : coverScale * zoom * 100;
    const slackX = Math.max(0, (totalW - 100) / 2);
    const slackY = Math.max(0, (totalH - 100) / 2);
    const tx = pan.x * slackX;
    const ty = pan.y * slackY;
    return {
      width: `${totalW}%`,
      height: `${totalH}%`,
      transform: `translate(calc(-50% + ${tx}%), calc(-50% + ${ty}%))`,
    };
  }, [naturalSize, currentAspectValue, zoom, pan]);

  const originalSize = file?.size ?? 0;
  const postSize = encoded?.blob.size ?? 0;
  const fitsLimit = encoded !== null && postSize <= maxBytes;
  const isOverLimit = encoded !== null && postSize > maxBytes;
  const savedPct =
    originalSize > 0 && postSize > 0
      ? Math.round(((originalSize - postSize) / originalSize) * 100)
      : 0;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragRef.current.startX) / Math.max(80, rect.width * 0.45);
    const dy = (e.clientY - dragRef.current.startY) / Math.max(80, rect.height * 0.45);
    setPan({
      x: Math.max(-1, Math.min(1, dragRef.current.originPanX + dx)),
      y: Math.max(-1, Math.min(1, dragRef.current.originPanY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const handleAutoFit = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!imageRef.current || autoFitting) return;
    const origin = snapshotElementCenter(e.currentTarget);
    setAutoFitting(true);
    try {
      const result = await autoFitImageToLimit({
        image: imageRef.current,
        aspect,
        zoom,
        panX: pan.x,
        panY: pan.y,
        maxBytes,
        initialQuality: quality,
        initialMaxDimension: maxDimension,
      });
      setQuality(result.quality);
      setMaxDimension(result.maxDimension);
      setEncoded({
        blob: result.blob,
        mimeType: result.mimeType,
        width: result.width,
        height: result.height,
      });
      if (result.fitsLimit) {
        emitCrudParticles("update", origin);
      }
    } catch {
      setEncodeError("Could not auto-reduce image size.");
    } finally {
      setAutoFitting(false);
    }
  };

  const handleConfirm = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!file || !encoded || !fitsLimit || encoding) return;
    const origin = snapshotElementCenter(e.currentTarget);
    emitCrudParticles("create", origin);
    onConfirm({
      ...encoded,
      fileName: file.name.trim(),
    });
  };

  return (
    <AnimatePresence>
      {open && file && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="crop-modal-title"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onCancel();
          }}
          className="fixed inset-0 z-[80] bg-on-secondary/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        >
          <motion.div
            initial={
              prefersReducedMotion
                ? false
                : { opacity: 0, y: 36, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? undefined
                : { opacity: 0, y: 28, scale: 0.98 }
            }
            transition={{ duration: 0.28, ease: MOTION_EASINGS.reveal }}
            className="w-full sm:max-w-lg max-h-[92dvh] rounded-t-[28px] sm:rounded-deck bg-warm-off-white border border-primary/20 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Mobile grab bar */}
            <span
              aria-hidden="true"
              className="sm:hidden mx-auto mt-2.5 block w-10 h-1 rounded-full bg-primary/25 shrink-0"
            />

            {/* Header */}
            <div className="px-5 pt-4 pb-3 border-b border-primary/15 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="crop-modal-title"
                    className="font-display text-lg sm:text-xl text-on-surface truncate"
                  >
                    Crop &amp; Optimize
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-[10px] uppercase tracking-wider border ${
                      isOverLimit
                        ? "bg-red-50 text-red-800 border-red-600/35"
                        : fitsLimit
                          ? "bg-emerald-50 text-emerald-800 border-emerald-600/35"
                          : "bg-warm-sand text-on-surface-muted border-primary/20"
                    }`}
                  >
                    {isOverLimit
                      ? "Over limit"
                      : fitsLimit
                        ? "Ready"
                        : "Sizing…"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-on-surface-muted truncate">
                  {file.name}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onCancel}
                aria-label="Cancel image editing"
                className="cms-btn-press w-9 h-9 rounded-full border border-primary/25 bg-soft-white flex items-center justify-center text-lg leading-none text-on-surface hover:bg-warm-sand cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Interactive Crop Stage with Red/Green Limit Border */}
              <div className="flex flex-col items-center">
                <div
                  ref={stageRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{
                    aspectRatio: `${currentAspectValue}`,
                  }}
                  className={`relative w-full max-w-[300px] sm:max-w-[320px] max-h-[34dvh] rounded-2xl overflow-hidden bg-warm-sand/60 border-2 select-none touch-none cursor-grab active:cursor-grabbing transition-colors ${
                    isOverLimit
                      ? "border-red-600 ring-4 ring-red-600/15"
                      : fitsLimit
                        ? "border-emerald-600 ring-4 ring-emerald-600/15"
                        : "border-primary/30"
                  }`}
                >
                  {sourceUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={sourceUrl}
                      alt="Crop preview"
                      draggable={false}
                      style={previewStyle}
                      className="pointer-events-none absolute left-1/2 top-1/2 max-w-none max-h-none"
                    />
                  )}

                  {/* Rule-of-thirds overlay while dragging */}
                  {isDragging && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                    >
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <span
                          key={idx}
                          className="border border-white/45 shadow-xs"
                        />
                      ))}
                    </div>
                  )}

                  {/* Drag hint badge */}
                  <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-on-secondary/65 text-white px-2.5 py-0.5 text-[10px] font-label uppercase tracking-wider backdrop-blur-xs">
                    Drag to crop
                  </span>
                </div>
              </div>

              {/* Aspect Ratio Pills & Zoom */}
              <div className="space-y-3 rounded-2xl border border-primary/15 bg-soft-white/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ASPECT_PRESET_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setAspect(opt.key);
                          setPan({ x: 0, y: 0 });
                        }}
                        className={`cms-btn-press rounded-full px-3 py-1 font-label text-[10px] uppercase cursor-pointer border transition-colors ${
                          aspect === opt.key
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-warm-off-white text-on-surface-muted border-primary/20 hover:text-on-surface"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    className="font-label text-[10px] uppercase text-on-surface-muted hover:text-on-surface underline underline-offset-4 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                {/* Zoom Slider */}
                <label className="flex items-center gap-3">
                  <span className="font-label text-[10px] uppercase text-on-surface-muted w-12 shrink-0">
                    Zoom
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-primary cursor-pointer"
                  />
                  <span className="font-meta text-xs text-on-surface tabular-nums w-10 text-right">
                    {zoom.toFixed(1)}×
                  </span>
                </label>
              </div>

              {/* Size Reduction Panel (Original vs Post + Quality Slider + Max Dim) */}
              <div
                className={`rounded-2xl border p-3.5 space-y-3 transition-colors ${
                  isOverLimit
                    ? "border-red-600/45 bg-red-50/60"
                    : fitsLimit
                      ? "border-emerald-600/45 bg-emerald-50/55"
                      : "border-primary/15 bg-soft-white/80"
                }`}
              >
                {/* Original vs Post Size */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <div>
                      <span className="block font-label text-[9px] uppercase text-on-surface-muted">
                        Original
                      </span>
                      <span className="font-semibold text-on-surface">
                        {formatBytes(originalSize)}
                      </span>
                    </div>
                    <span aria-hidden="true" className="text-on-surface-muted">
                      →
                    </span>
                    <div>
                      <span className="block font-label text-[9px] uppercase text-on-surface-muted">
                        New Size
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isOverLimit
                            ? "text-red-800"
                            : fitsLimit
                              ? "text-emerald-800"
                              : "text-on-surface"
                        }`}
                      >
                        {encoding ? (
                          <Win10Spinner size="sm" label="Encoding" />
                        ) : encoded ? (
                          formatBytes(postSize)
                        ) : (
                          "—"
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block font-label text-[9px] uppercase text-on-surface-muted">
                      Limit: {formatBytes(maxBytes)}
                    </span>
                    {encoded && (
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          isOverLimit
                            ? "text-red-800"
                            : savedPct > 0
                              ? "text-emerald-800"
                              : "text-on-surface-muted"
                        }`}
                      >
                        {isOverLimit
                          ? `Exceeds by ${formatBytes(postSize - maxBytes)}`
                          : savedPct > 0
                            ? `${savedPct}% smaller · ${encoded.width}×${encoded.height}`
                            : `${encoded.width}×${encoded.height}`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quality / Size Reduction Slider */}
                <label className="flex items-center gap-3">
                  <span className="font-label text-[10px] uppercase text-on-surface-muted w-14 shrink-0">
                    Quality
                  </span>
                  <input
                    type="range"
                    min={0.15}
                    max={0.95}
                    step={0.01}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="flex-1 accent-primary cursor-pointer"
                  />
                  <span className="font-meta text-xs text-on-surface tabular-nums w-10 text-right">
                    {Math.round(quality * 100)}%
                  </span>
                </label>

                {/* Max Dimension Presets + Auto-fit Button */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-label text-[10px] uppercase text-on-surface-muted mr-0.5">
                      Max:
                    </span>
                    {MAX_DIMENSION_PRESETS.map((dim) => (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => setMaxDimension(dim)}
                        className={`cms-btn-press rounded-lg px-2 py-1 font-label text-[10px] tabular-nums cursor-pointer border transition-colors ${
                          maxDimension === dim
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-soft-white text-on-surface-muted border-primary/20 hover:text-on-surface"
                        }`}
                      >
                        {dim}
                      </button>
                    ))}
                  </div>

                  {isOverLimit && (
                    <button
                      type="button"
                      disabled={autoFitting}
                      onClick={handleAutoFit}
                      className="cms-btn-press rounded-xl bg-red-700 text-white px-3 py-1.5 font-label text-[10px] uppercase cursor-pointer hover:bg-red-800 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {autoFitting ? (
                        <>
                          <Win10Spinner size="sm" className="text-white" />
                          <span>Reducing…</span>
                        </>
                      ) : (
                        <span>Auto-reduce to fit</span>
                      )}
                    </button>
                  )}
                </div>

                {encodeError && (
                  <p className="text-xs text-red-800 font-medium">
                    {encodeError}
                  </p>
                )}
              </div>
            </div>

            {/* Sticky Thumb-Friendly Footer */}
            <div
              className="px-5 py-3.5 border-t border-primary/15 bg-soft-white/90 backdrop-blur-md flex items-center justify-between gap-3 shrink-0"
              style={{
                paddingBottom: "max(0.875rem, env(safe-area-inset-bottom))",
              }}
            >
              <button
                type="button"
                onClick={onCancel}
                className="cms-btn-press rounded-xl border border-primary/25 bg-soft-white px-4 py-2.5 font-label text-label-xs uppercase text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!fitsLimit || encoding || autoFitting}
                onClick={handleConfirm}
                className="cms-btn-press flex-1 sm:flex-initial rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 font-label text-label-xs uppercase shadow-sm cursor-pointer disabled:bg-primary/25 disabled:text-on-surface-muted disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
                <span>
                  {isOverLimit ? "Reduce Size to Confirm" : "Confirm Photo"}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
