"use client";

import { useEffect, useRef, useState } from "react";

export type InstagramEmbedKind = "reel" | "p" | "tv";

export function extractInstagramShortcode(rawUrl: string): {
  kind: InstagramEmbedKind;
  shortcode: string;
} | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (!parsed.hostname.includes("instagram.com")) return null;
    const match = /^\/(reel|p|tv)\/([A-Za-z0-9_-]+)/.exec(parsed.pathname);
    if (!match) return null;
    return {
      kind: match[1] as InstagramEmbedKind,
      shortcode: match[2],
    };
  } catch {
    return null;
  }
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Renders an Instagram `/embed/` iframe at Instagram's native card dimensions
 * (~400px on tablet/desktop, full container width down to Instagram's 326px
 * minimum on mobile, and clean proportional scaling below 326px).
 * Listens for Instagram's native `MEASURE` postMessage so the frame height
 * matches the real Reel/Post without nested scrollbars or empty whitespace.
 */
export function InstagramEmbedFrame({
  embedSrc,
  title,
  kind = "reel",
  onError,
}: {
  embedSrc: string;
  title: string;
  kind?: InstagramEmbedKind;
  onError?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number>(400);
  const [measuredBySrc, setMeasuredBySrc] = useState<{
    src: string;
    height: number;
  } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const update = () => {
      const w = Math.floor(el.clientWidth);
      if (w > 0) setAvailableWidth(w);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        typeof event.origin !== "string" ||
        !event.origin.includes("instagram.com")
      ) {
        return;
      }
      if (
        iframeRef.current?.contentWindow &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }

      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (
          data?.type === "MEASURE" &&
          typeof data?.details?.height === "number" &&
          Number.isFinite(data.details.height)
        ) {
          const nextHeight = Math.max(
            320,
            Math.min(820, Math.ceil(data.details.height))
          );
          setMeasuredBySrc({ src: embedSrc, height: nextHeight });
        }
      } catch {
        // Ignore unrelated postMessage payloads
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [embedSrc]);

  const measuredHeight =
    measuredBySrc?.src === embedSrc ? measuredBySrc.height : null;

  // Desktop/tablet: comfortable ~400px width.
  // Mobile (326px-399px): full available width at 1:1 scale (crisp, native).
  // Narrow mobile (<326px): keep iframe at Instagram's 326px floor and scale to fit.
  const nativeWidth =
    availableWidth >= 400 ? 400 : Math.max(326, availableWidth);
  const defaultRatio = kind === "reel" || kind === "tv" ? 1.42 : 1.24;
  const nativeHeight =
    measuredHeight ?? Math.round(nativeWidth * defaultRatio);

  const scale = availableWidth < nativeWidth ? availableWidth / nativeWidth : 1;
  const boxWidth = Math.min(nativeWidth, availableWidth);
  const boxHeight = Math.round(nativeHeight * scale);

  return (
    <div ref={wrapRef} className="ig-preview-frame-outer">
      <div
        className="ig-preview-frame-box"
        style={{
          width: `${boxWidth}px`,
          height: `${boxHeight}px`,
        }}
      >
        <iframe
          ref={iframeRef}
          title={title}
          src={embedSrc}
          width={nativeWidth}
          height={nativeHeight}
          scrolling="no"
          onError={onError}
          className="ig-preview-iframe"
          style={{
            width: `${nativeWidth}px`,
            height: `${nativeHeight}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: scale < 1 ? "top left" : undefined,
          }}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          loading="lazy"
        />
      </div>
    </div>
  );
}

export function InstagramPreviewCard({
  url,
  error,
  onChangeUrl,
  onClearUrl,
}: {
  url: string;
  error?: string;
  onChangeUrl: (next: string) => void;
  onClearUrl: () => void;
}) {
  const [embedBlocked, setEmbedBlocked] = useState(false);
  const [showEmbed, setShowEmbed] = useState(true);

  const trimmed = url.trim();
  const isUrlValid = trimmed.length > 0 && isValidHttpUrl(trimmed);
  const parsedIg = isUrlValid ? extractInstagramShortcode(trimmed) : null;
  const embedSrc = parsedIg
    ? `https://www.instagram.com/${parsedIg.kind}/${parsedIg.shortcode}/embed/`
    : null;
  const showingEmbed = Boolean(embedSrc && showEmbed && !embedBlocked);

  return (
    <div className="ig-preview-shell space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 px-0.5">
          <label
            htmlFor="gallery-instagram-url"
            className="text-xs font-medium uppercase tracking-wider text-on-surface-muted"
          >
            Instagram Video / Reel URL <span className="text-red-700">*</span>
          </label>
          {trimmed && (
            <button
              type="button"
              onClick={() => {
                setEmbedBlocked(false);
                onClearUrl();
              }}
              className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
            >
              Remove URL
            </button>
          )}
        </div>
        <input
          id="gallery-instagram-url"
          type="url"
          value={url}
          onChange={(e) => {
            setEmbedBlocked(false);
            setShowEmbed(true);
            onChangeUrl(e.target.value);
          }}
          placeholder="https://www.instagram.com/reel/..."
          aria-invalid={Boolean(error)}
          className={`w-full h-11 rounded-xl border bg-white px-3.5 text-base sm:text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/25 ${
            error ? "border-red-700/70" : "border-primary/25"
          }`}
        />
        {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
      </div>

      {/* Integrated Preview */}
      {isUrlValid && (
        <div
          className={`ig-preview-card ${
            showingEmbed ? "" : "ig-preview-card--fallback"
          }`}
        >
          {showingEmbed && embedSrc && parsedIg ? (
            <>
              <div className="ig-preview-card-header">
                <span className="font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
                  Instagram {parsedIg.kind === "reel" ? "Reel" : "Post"} Preview
                </span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <button
                    type="button"
                    onClick={() => setShowEmbed(false)}
                    className="text-xs text-on-surface-muted hover:text-on-surface cursor-pointer"
                  >
                    Hide embed
                  </button>
                  <a
                    href={trimmed}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
                  >
                    Open in Instagram ↗
                  </a>
                </div>
              </div>

              <InstagramEmbedFrame
                embedSrc={embedSrc}
                kind={parsedIg.kind}
                title={`Instagram ${parsedIg.kind === "reel" ? "Reel" : "Post"} preview`}
                onError={() => setEmbedBlocked(true)}
              />
            </>
          ) : (
            <div className="ig-preview-fallback">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFE7DD] text-primary">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-on-surface">
                    Video link ready
                  </p>
                  <p className="truncate text-xs text-on-surface-muted">
                    {trimmed}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {embedSrc && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmbedBlocked(false);
                      setShowEmbed(true);
                    }}
                    className="rounded-lg border border-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-on-surface hover:bg-[#FAF7F2] cursor-pointer"
                  >
                    Load preview
                  </button>
                )}
                <a
                  href={trimmed}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-on-primary hover:bg-primary/90"
                >
                  Watch ↗
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
