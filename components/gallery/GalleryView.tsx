"use client";

import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MaskHeading } from "@/components/motion/MaskHeading";
import { Reveal } from "@/components/motion/Reveal";
import { useSmoothScroll } from "@/components/motion/SmoothScrollProvider";
import { InstagramIcon } from "@/components/ui/Icons";
import {
  formatGalleryDate,
  INSTAGRAM_HANDLE,
  INSTAGRAM_PROFILE_URL,
} from "@/data/gallery/data";
import type {
  GalleryInstagramItem,
  GalleryPhotoItem,
  GalleryTeamTab,
} from "@/data/gallery/types";
import { MOTION_STAGGER } from "@/lib/motion/tokens";

const WARM_BLUR_DATA_URL =
  "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'%3E%3Crect width='16' height='10' fill='%23EDE3D8'/%3E%3C/svg%3E";

const INITIAL_VISIBLE_PHOTOS = 8;
const LOAD_MORE_STEP = 8;

type SortOrder = "newest" | "oldest";

interface GalleryViewProps {
  photos: GalleryPhotoItem[];
  featuredTrio: GalleryPhotoItem[];
  instagramPosts: GalleryInstagramItem[];
  teamTabs: GalleryTeamTab[];
  totalTeamsCount: number;
}

function ExpandIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="15 3 21 3 21 9" />
      <polyline points="9 21 3 21 3 15" />
      <line x1="21" x2="14" y1="3" y2="10" />
      <line x1="3" x2="10" y1="21" y2="14" />
    </svg>
  );
}

function PlayIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  );
}

function CarouselIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function ChevronDownIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ShareLinkIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export function GalleryView({
  photos,
  featuredTrio,
  instagramPosts,
  teamTabs,
  totalTeamsCount,
}: GalleryViewProps) {
  const { scrollTo } = useSmoothScroll();

  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [visibleCount, setVisibleCount] = useState<number>(
    INITIAL_VISIBLE_PHOTOS
  );
  const [igVeilLifted, setIgVeilLifted] = useState<boolean>(
    instagramPosts.length <= 6
  );

  // Lightbox state
  const [lightboxList, setLightboxList] = useState<GalleryPhotoItem[]>(photos);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareFeedback, setShareFeedback] = useState<"idle" | "copied">("idle");
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const filteredPhotos = useMemo(() => {
    const base =
      selectedTeam === "all"
        ? photos
        : photos.filter((item) => item.team === selectedTeam);

    return [...base].sort((a, b) => {
      if (a.dateIso === b.dateIso) return 0;
      return sortOrder === "newest"
        ? b.dateIso.localeCompare(a.dateIso)
        : a.dateIso.localeCompare(b.dateIso);
    });
  }, [photos, selectedTeam, sortOrder]);

  const displayedPhotos = useMemo(
    () => filteredPhotos.slice(0, visibleCount),
    [filteredPhotos, visibleCount]
  );

  const remainingPhotos = Math.max(
    0,
    filteredPhotos.length - displayedPhotos.length
  );

  const latestUpdatedDate = useMemo(() => {
    if (photos.length === 0) return "24 DEC 2026";
    const newestIso = photos.reduce(
      (max, item) => (item.dateIso > max ? item.dateIso : max),
      photos[0].dateIso
    );
    return formatGalleryDate(newestIso);
  }, [photos]);

  const visibleIgPosts = useMemo(
    () => instagramPosts.slice(0, 9),
    [instagramPosts]
  );

  const extraIgCount = Math.max(0, instagramPosts.length - 6);

  const openLightbox = useCallback(
    (
      list: GalleryPhotoItem[],
      idx: number,
      triggerEl?: HTMLElement | null
    ) => {
      if (list.length === 0) return;
      if (triggerEl) {
        lastTriggerRef.current = triggerEl;
      }
      setLightboxList(list);
      setLightboxIndex(((idx % list.length) + list.length) % list.length);
      setShareFeedback("idle");
    },
    []
  );

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    setShareFeedback("idle");
    if (lastTriggerRef.current) {
      lastTriggerRef.current.focus();
      lastTriggerRef.current = null;
    }
  }, []);

  // Deep-link support (?photo=<id>) without blocking static/cached render
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const photoId = params.get("photo");
    if (!photoId) return;
    const idx = photos.findIndex((p) => p.id === photoId);
    if (idx < 0) return;

    const frame = window.requestAnimationFrame(() => {
      setLightboxList(photos);
      setLightboxIndex(idx);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [photos]);

  // Body scroll lock, Escape, and arrow key navigation for Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? 0
            : (prev - 1 + lightboxList.length) % lightboxList.length
        );
        setShareFeedback("idle");
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? 0 : (prev + 1) % lightboxList.length
        );
        setShareFeedback("idle");
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, lightboxList.length, closeLightbox]);

  const activePhoto =
    lightboxIndex !== null ? lightboxList[lightboxIndex] ?? null : null;

  const handleSharePhoto = async () => {
    if (!activePhoto) return;
    const url = new URL(window.location.href);
    url.searchParams.set("photo", activePhoto.id);
    const shareUrl = url.toString();

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${activePhoto.title} — Jesus Youth Pala`,
          text: activePhoto.caption ?? activePhoto.title,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback("copied");
      window.setTimeout(() => setShareFeedback("idle"), 2000);
    } catch {
      setShareFeedback("idle");
    }
  };

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: string
  ) => {
    e.preventDefault();
    scrollTo(target);
  };

  const handleTeamFilterChange = (teamValue: string) => {
    setSelectedTeam(teamValue);
    setVisibleCount(
      teamValue === "all" ? INITIAL_VISIBLE_PHOTOS : photos.length
    );
  };

  const handleIgButtonClick = () => {
    if (!igVeilLifted) {
      setIgVeilLifted(true);
    } else {
      window.open(INSTAGRAM_PROFILE_URL, "_blank", "noopener,noreferrer");
    }
  };

  const heroPrimary = featuredTrio[0] ?? null;
  const heroSecondaryTop = featuredTrio[1] ?? null;
  const heroSecondaryBottom = featuredTrio[2] ?? null;

  return (
    <main className="w-full gallery-page-bg text-on-surface">
      {/* 1. PAGE OPENER */}
      <section className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-page-margin pt-10 md:pt-14 lg:pt-16">
        <nav
          aria-label="Breadcrumb"
          className="font-label text-label-sm text-on-surface-muted flex items-center gap-gutter-sm"
        >
          <Link
            href="/"
            className="hover:text-on-surface transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xs"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">Gallery</span>
        </nav>

        <div className="mt-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-gutter-lg items-center">
          {/* LEFT (Columns 1-5) */}
          <div className="lg:col-span-5 flex flex-col items-start">
            <Reveal direction="fade" delay={0}>
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                GALLERY · MEMORIES &amp; MOMENTS
              </span>
            </Reveal>

            <Reveal direction="up" delay={0.04}>
              <h1 className="mt-gutter-lg opener-title-88 text-on-surface text-balance">
                Moments
                <br />
                we <em className="italic">treasure.</em>
              </h1>
            </Reveal>

            <Reveal direction="up" delay={MOTION_STAGGER.default}>
              <p className="mt-gutter-xl font-body text-body-md text-on-surface max-w-[380px] text-pretty">
                Prayer nights, retreats, celebrations and missions: the life of
                our community, captured.
              </p>
            </Reveal>

            <Reveal direction="fade" delay={MOTION_STAGGER.default * 2}>
              <p className="mt-gutter-xl font-label text-label-sm uppercase text-on-surface-muted tabular-nums">
                {String(photos.length).padStart(2, "0")} PHOTOGRAPHS ·{" "}
                {String(totalTeamsCount).padStart(2, "0")} TEAMS · UPDATED{" "}
                {latestUpdatedDate}
              </p>
            </Reveal>

            <Reveal direction="fade" delay={MOTION_STAGGER.default * 3}>
              <div className="mt-gutter-xl flex flex-wrap items-center gap-x-gutter-xl gap-y-gutter-sm">
                <a
                  href="#photographs"
                  onClick={(e) => handleAnchorClick(e, "#photographs")}
                  className="min-h-[44px] inline-flex items-center font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  BROWSE PHOTOGRAPHS ↓
                </a>
                <a
                  href="#on-instagram"
                  onClick={(e) => handleAnchorClick(e, "#on-instagram")}
                  className="min-h-[44px] inline-flex items-center font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  WATCH ON INSTAGRAM ↓
                </a>
              </div>
            </Reveal>
          </div>

          {/* RIGHT (Columns 6-12): FEATURED TRIO asymmetric mosaic */}
          <div className="lg:col-span-7 relative">
            {/* Faint circular linework drifting off the top-right */}
            <svg
              className="pointer-events-none absolute -top-10 -right-8 md:-top-14 md:-right-14 w-52 h-52 md:w-64 md:h-64 z-0"
              viewBox="0 0 260 260"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="130"
                cy="130"
                r="78"
                stroke="#6F4E37"
                strokeOpacity="0.10"
                strokeWidth="1"
              />
              <circle
                cx="130"
                cy="130"
                r="112"
                stroke="#6F4E37"
                strokeOpacity="0.07"
                strokeWidth="1"
              />
              <circle
                cx="130"
                cy="130"
                r="128"
                stroke="#6F4E37"
                strokeOpacity="0.05"
                strokeWidth="1"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-12 gap-3 sm:gap-5 items-start">
              {/* Tall primary image (4:5) with small caption below it ONLY */}
              {heroPrimary && (
                <div className="col-span-7">
                  <button
                    type="button"
                    onClick={(e) =>
                      openLightbox(featuredTrio, 0, e.currentTarget)
                    }
                    aria-label={`View featured photograph: ${heroPrimary.title}`}
                    className="photo-entry group block w-full text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-card"
                  >
                    <div className="relative w-full h-[300px] sm:h-[420px] lg:h-[500px] rounded-card overflow-hidden bg-warm-sand">
                      <Image
                        src={heroPrimary.imageSrc}
                        alt={heroPrimary.alt}
                        fill
                        priority
                        sizes="(max-width: 1023px) 58vw, 35vw"
                        placeholder="blur"
                        blurDataURL={WARM_BLUR_DATA_URL}
                        className="gallery-photo-grade object-cover"
                      />
                      <span
                        className="photo-entry-expand absolute top-3 right-3 w-9 h-9 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                        aria-hidden="true"
                      >
                        <ExpandIcon />
                      </span>
                    </div>
                  </button>
                  <div className="mt-3">
                    <div className="font-body text-body-xs text-on-surface">
                      {heroPrimary.title} · {heroPrimary.dateLabel}
                    </div>
                    {heroPrimary.team && (
                      <div className="mt-0.5 font-label text-label-xs uppercase text-on-surface-muted">
                        {heroPrimary.team}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Two stacked landscape images on the right */}
              <div className="col-span-5 flex flex-col gap-3 sm:gap-5">
                {heroSecondaryTop && (
                  <button
                    type="button"
                    onClick={(e) =>
                      openLightbox(featuredTrio, 1, e.currentTarget)
                    }
                    aria-label={`View featured photograph: ${heroSecondaryTop.title}`}
                    className="photo-entry group block w-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-card"
                  >
                    <div className="relative w-full h-[144px] sm:h-[200px] lg:h-[240px] rounded-card overflow-hidden bg-warm-sand">
                      <Image
                        src={heroSecondaryTop.imageSrc}
                        alt={heroSecondaryTop.alt}
                        fill
                        sizes="(max-width: 1023px) 40vw, 24vw"
                        placeholder="blur"
                        blurDataURL={WARM_BLUR_DATA_URL}
                        className="gallery-photo-grade object-cover"
                      />
                      <span
                        className="photo-entry-expand absolute top-3 right-3 w-9 h-9 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                        aria-hidden="true"
                      >
                        <ExpandIcon />
                      </span>
                    </div>
                  </button>
                )}

                {heroSecondaryBottom && (
                  <button
                    type="button"
                    onClick={(e) =>
                      openLightbox(featuredTrio, 2, e.currentTarget)
                    }
                    aria-label={`View featured photograph: ${heroSecondaryBottom.title}`}
                    className="photo-entry group block w-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-card"
                  >
                    <div className="relative w-full h-[144px] sm:h-[200px] lg:h-[240px] rounded-card overflow-hidden bg-warm-sand">
                      <Image
                        src={heroSecondaryBottom.imageSrc}
                        alt={heroSecondaryBottom.alt}
                        fill
                        sizes="(max-width: 1023px) 40vw, 24vw"
                        placeholder="blur"
                        blurDataURL={WARM_BLUR_DATA_URL}
                        className="gallery-photo-grade object-cover"
                      />
                      <span
                        className="photo-entry-expand absolute top-3 right-3 w-9 h-9 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                        aria-hidden="true"
                      >
                        <ExpandIcon />
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SECTION 01: PHOTOGRAPHS (masonry archive) */}
      <section
        id="photographs"
        className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-page-margin pt-20 md:pt-28 lg:pt-[140px] scroll-mt-10"
      >
        <div className="border-t border-primary/30 pt-gutter-md flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            01 — PHOTOGRAPHS
          </span>
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            COMMUNITY ARCHIVE
          </span>
        </div>

        <MaskHeading className="mt-gutter-lg section-heading-48 text-on-surface">
          From our <em className="italic">gatherings</em>
        </MaskHeading>

        {/* CONTROLS ROW (between hairlines, 56px min height) */}
        <div className="mt-gutter-xl border-t border-b border-primary/30 min-h-[56px] py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Team filter text tabs */}
          <div
            className="flex items-center gap-5 overflow-x-auto no-scrollbar xl:flex-wrap pb-1 xl:pb-0"
            role="tablist"
            aria-label="Filter photographs by team"
          >
            {teamTabs.map((tab) => {
              const isActive = selectedTeam === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTeamFilterChange(tab.value)}
                  className={`relative pb-1.5 shrink-0 whitespace-nowrap font-label text-label-sm uppercase cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs ${
                    isActive
                      ? "text-on-surface"
                      : "text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <motion.span
                      layoutId="gallery-filter-tab-underline"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Count + Sort select */}
          <div className="flex items-center justify-between xl:justify-end gap-gutter-lg shrink-0">
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              Showing {displayedPhotos.length} of {filteredPhotos.length}
            </span>
            <label htmlFor="photo-sort" className="sr-only">
              Sort photographs
            </label>
            <select
              id="photo-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="bg-transparent border-0 border-b border-primary/40 py-1 pr-6 pl-0 font-label text-label-sm text-on-surface focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {/* MASONRY GRID + BLURRED LOAD-MORE VEIL */}
        {displayedPhotos.length === 0 ? (
          <div className="mt-10 rounded-deck border border-primary/20 bg-soft-white/60 px-6 py-16 text-center">
            <p className="font-headline text-headline-md text-on-surface">
              No photographs in this collection yet.
            </p>
            <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted">
              Try choosing another team filter or check back soon as new
              memories are added.
            </p>
            <button
              type="button"
              onClick={() => handleTeamFilterChange("all")}
              className="mt-gutter-lg min-h-[44px] px-6 rounded-xl border border-primary/30 font-label text-label-sm uppercase text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
            >
              Show all photographs
            </button>
          </div>
        ) : (
          <div className="relative mt-10">
            <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6">
              {displayedPhotos.map((photo, idx) => (
                <article
                  key={photo.id}
                  onClick={(e) =>
                    openLightbox(filteredPhotos, idx, e.currentTarget)
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openLightbox(filteredPhotos, idx, e.currentTarget);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`View photograph: ${photo.title}`}
                  className="photo-entry mb-10 break-inside-avoid cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-card"
                >
                  <div
                    className="relative w-full rounded-card overflow-hidden bg-warm-sand"
                    style={{ height: `${photo.heightPx}px` }}
                  >
                    <Image
                      src={photo.imageSrc}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
                      placeholder="blur"
                      blurDataURL={WARM_BLUR_DATA_URL}
                      className="gallery-photo-grade object-cover"
                    />
                    <span
                      className="photo-entry-expand absolute top-3 right-3 w-9 h-9 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                      aria-hidden="true"
                    >
                      <ExpandIcon />
                    </span>
                  </div>
                  <h3 className="mt-3 masonry-caption-16 text-on-surface line-clamp-2">
                    {photo.title}
                  </h3>
                  <p className="mt-1 font-label text-label-xs uppercase text-on-surface-muted tabular-nums">
                    {photo.team
                      ? `${photo.team} · ${photo.dateLabel}`
                      : photo.dateLabel}
                  </p>
                </article>
              ))}
            </div>

            {remainingPhotos > 0 && (
              <>
                <div className="masonry-blur-veil" aria-hidden="true" />
                <div className="relative z-10 -mt-20 flex flex-col items-center pb-4">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => prev + LOAD_MORE_STEP)
                    }
                    className="load-more-glass inline-flex items-center justify-center gap-gutter-sm font-label text-label-sm uppercase text-on-surface cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    <span>LOAD MORE PHOTOS</span>
                    <ChevronDownIcon className="text-on-surface-muted" />
                  </button>
                  <span className="mt-gutter-sm font-label text-label-sm text-on-surface-muted tabular-nums">
                    {remainingPhotos} more
                  </span>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* 3. SECTION 02: ON INSTAGRAM (latest 9) */}
      <section
        id="on-instagram"
        className="mt-20 md:mt-28 lg:mt-[140px] w-full bg-warm-sand/30 scroll-mt-10"
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-page-margin pt-16 md:pt-20 pb-20 md:pb-24">
          <div className="border-t border-primary/30 pt-gutter-md flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              02 — ON INSTAGRAM
            </span>
          </div>

          <div className="mt-gutter-lg flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
            <div>
              <MaskHeading className="section-heading-48 text-on-surface">
                Follow the story <em className="italic">as it happens</em>
              </MaskHeading>
              <a
                href={INSTAGRAM_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-gutter-md inline-flex items-center gap-gutter-sm font-body text-body-sm text-on-surface-muted hover:text-on-surface transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
              >
                <InstagramIcon width="16" height="16" className="text-on-surface" />
                <span>{INSTAGRAM_HANDLE}</span>
              </a>
            </div>

            <div className="flex flex-col items-start md:items-end gap-gutter-md">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                LATEST {visibleIgPosts.length} · NEWEST FIRST
              </span>
              <a
                href={INSTAGRAM_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 px-gutter-lg rounded-xl bg-primary text-on-primary font-label text-label-sm uppercase inline-flex items-center gap-gutter-sm hover:bg-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>FOLLOW ON INSTAGRAM</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* 3x3 GRID + THE "VIEW MORE" VEIL */}
          <div className="relative mt-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleIgPosts.map((item) => {
                const isReel = item.kind === "reel";
                const isCarousel = item.kind === "carousel";
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open Instagram ${item.kind}: ${item.caption}`}
                    className="ig-tile group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-card"
                  >
                    <div className="relative w-full h-[380px] sm:h-[420px] lg:h-[460px] rounded-card overflow-hidden bg-warm-sand">
                      {item.imageSrc ? (
                        <Image
                          src={item.imageSrc}
                          alt={item.alt}
                          fill
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                          placeholder="blur"
                          blurDataURL={WARM_BLUR_DATA_URL}
                          className="gallery-photo-grade object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col justify-between p-7 bg-gradient-to-br from-pale-lavender/70 via-warm-off-white to-warm-sand">
                          <span className="font-label text-label-xs uppercase text-on-surface-muted">
                            {INSTAGRAM_HANDLE}
                            {item.teamName ? ` · ${item.teamName}` : ""}
                          </span>
                          <span className="font-display text-2xl sm:text-3xl leading-[1.18] text-on-surface text-balance">
                            {item.caption}
                          </span>
                          <span className="font-label text-label-xs uppercase text-on-surface">
                            WATCH REEL ↗
                          </span>
                        </div>
                      )}

                      {/* Top-right type marker */}
                      {(isReel || isCarousel) && (
                        <span
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                          aria-hidden="true"
                        >
                          {isReel ? <PlayIcon /> : <CarouselIcon />}
                        </span>
                      )}

                      {/* Centered 64px frosted play button + progress hairline for Reels */}
                      {isReel && (
                        <>
                          <span
                            className="ig-play-center absolute inset-0 m-auto w-16 h-16 rounded-full bg-soft-white/75 flex items-center justify-center text-on-surface"
                            aria-hidden="true"
                          >
                            <PlayIcon size={24} />
                          </span>
                          <div
                            className="ig-progress-bar absolute inset-x-0 bottom-0 h-1 bg-warm-off-white/40"
                            aria-hidden="true"
                          >
                            <div className="h-full w-2/5 bg-primary" />
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="font-label text-label-xs uppercase text-on-surface-muted">
                        {item.timeAgoLabel}
                      </div>
                      <p className="mt-1 font-body text-body-xs text-on-surface-muted group-hover:text-on-surface transition-colors line-clamp-1">
                        {item.caption}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Progressive blur veil over row 3 */}
            {visibleIgPosts.length > 6 && (
              <>
                <div
                  className={`ig-blur-veil ${igVeilLifted ? "opacity-0" : "opacity-100"}`}
                  aria-hidden="true"
                />

                <div
                  className={`relative z-10 flex flex-col items-center transition-all duration-300 ${
                    igVeilLifted ? "mt-10" : "-mt-32"
                  }`}
                >
                  <button
                    type="button"
                    onClick={handleIgButtonClick}
                    className="view-more-glass px-6 inline-flex items-center justify-center gap-4 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                  >
                    <span className="inline-flex items-center gap-2 font-label text-label-md uppercase text-on-surface whitespace-nowrap">
                      <span>
                        {igVeilLifted ? "OPEN INSTAGRAM ↗" : "VIEW MORE"}
                      </span>
                      {!igVeilLifted && (
                        <ChevronDownIcon className="view-more-chevron text-on-surface-muted" />
                      )}
                    </span>
                    <span
                      className="w-px h-6 bg-primary/30 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm text-on-surface tabular-nums whitespace-nowrap">
                      {igVeilLifted
                        ? INSTAGRAM_HANDLE
                        : `+ ${extraIgCount} posts`}
                    </span>
                  </button>

                  <a
                    href={INSTAGRAM_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 min-h-[44px] inline-flex items-center font-meta text-meta-sm text-on-surface-muted hover:text-on-surface transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-xs"
                  >
                    or open {INSTAGRAM_HANDLE} on Instagram ↗
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 4. CLOSING INVITATION */}
      <section className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-page-margin pt-20 md:pt-24 lg:pt-[120px] pb-16">
        <div className="border-t border-primary/30 pt-10 flex flex-wrap items-center justify-between gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-on-surface">
            Were you there? <em className="italic">Share your photos with us.</em>
          </h2>
          <Link
            href="/#contact"
            className="min-h-[44px] inline-flex items-center gap-gutter-md font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-full"
          >
            <span>SEND PHOTOS</span>
            <span
              className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center text-body-sm"
              aria-hidden="true"
            >
              ↗
            </span>
          </Link>
        </div>
      </section>

      {/* 5. PHOTOGRAPH LIGHTBOX OVERLAY */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-caption"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
          className="fixed inset-0 z-50 bg-warm-off-white/95 backdrop-blur-sm overflow-y-auto px-5 md:px-12 lg:px-page-margin py-8 md:py-10"
        >
          <div className="max-w-[1100px] mx-auto flex flex-col items-center">
            <div className="w-full flex items-center justify-between gap-4 border-b border-primary/25 pb-gutter-md">
              <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                {lightboxIndex + 1} / {lightboxList.length}
              </span>

              <div className="flex items-center gap-gutter-lg">
                <button
                  type="button"
                  onClick={handleSharePhoto}
                  className="min-h-[44px] inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-on-surface hover:text-on-secondary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xs"
                >
                  <ShareLinkIcon />
                  <span>{shareFeedback === "copied" ? "Copied" : "Share"}</span>
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="w-11 h-11 rounded-full border border-primary/30 flex items-center justify-center text-lg leading-none text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="mt-gutter-xl w-full flex items-center justify-between gap-3 sm:gap-gutter-lg">
              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(
                    (lightboxIndex - 1 + lightboxList.length) %
                      lightboxList.length
                  );
                  setShareFeedback("idle");
                }}
                aria-label="Previous photograph"
                className="w-11 h-11 rounded-full border border-primary/30 flex items-center justify-center text-xl leading-none text-on-surface hover:bg-primary hover:text-on-primary transition-colors shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                ‹
              </button>

              <div className="relative flex-1 h-[52vh] sm:h-[64vh] lg:h-[72vh] rounded-card overflow-hidden">
                <Image
                  src={activePhoto.imageSrc}
                  alt={activePhoto.alt}
                  fill
                  sizes="(max-width: 1024px) 90vw, 1000px"
                  className="object-contain"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setLightboxIndex((lightboxIndex + 1) % lightboxList.length);
                  setShareFeedback("idle");
                }}
                aria-label="Next photograph"
                className="w-11 h-11 rounded-full border border-primary/30 flex items-center justify-center text-xl leading-none text-on-surface hover:bg-primary hover:text-on-primary transition-colors shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                ›
              </button>
            </div>

            <div className="mt-gutter-lg text-center max-w-[720px]">
              <h3
                id="lightbox-caption"
                className="lightbox-caption-28 text-on-surface"
              >
                {activePhoto.title}
              </h3>
              {activePhoto.caption && (
                <p className="mt-gutter-xs font-body text-body-sm text-on-surface-muted text-pretty">
                  {activePhoto.caption}
                </p>
              )}
              <p className="mt-gutter-xs font-label text-label-sm uppercase text-on-surface-muted tabular-nums">
                {activePhoto.team
                  ? `${activePhoto.team} · ${activePhoto.dateLabel}`
                  : activePhoto.dateLabel}
              </p>
              {activePhoto.externalFolderUrl && (
                <a
                  href={activePhoto.externalFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-gutter-md inline-flex min-h-[44px] items-center gap-1.5 font-label text-label-sm uppercase text-on-surface border-b border-primary/40 hover:border-primary transition-colors"
                >
                  <span>Open full album</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
