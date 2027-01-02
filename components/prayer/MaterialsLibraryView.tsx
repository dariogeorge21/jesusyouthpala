"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PrayerContentRenderer } from "@/components/prayer/PrayerContentRenderer";
import type { MaterialRecord } from "@/lib/cms/types";

export function MaterialsLibraryView({
  materials,
}: {
  materials: MaterialRecord[];
}) {
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(
    materials[0]?.id ?? null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.excerpt.toLowerCase().includes(q) ||
        (m.content ?? "").toLowerCase().includes(q)
    );
  }, [materials, search]);

  return (
    <main className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-16 xl:px-[120px] pt-8 md:pt-12 pb-20">
      {/* Header */}
      <div className="border-b border-primary/20 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-px bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              FORMATION &amp; RESOURCES
            </span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-on-surface leading-[1.08]">
            Spiritual Materials
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted text-pretty">
            Formation guides, printable PDFs, visual resources, and reference
            documents curated for our youth community in Pala.
          </p>
        </div>

        <div className="w-full md:w-72">
          <label htmlFor="materials-search" className="sr-only">
            Search materials
          </label>
          <input
            id="materials-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search materials…"
            className="w-full h-11 rounded-full border border-primary/25 bg-soft-white/90 px-4 text-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Materials List */}
      <div className="mt-10 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-deck border border-primary/15 bg-soft-white/80 p-12 text-center space-y-2">
            <p className="font-display text-2xl text-on-surface">
              {materials.length === 0
                ? "No materials published yet."
                : "No materials match your search."}
            </p>
            <p className="text-sm text-on-surface-muted">
              {materials.length === 0
                ? "Resources uploaded by the Intercession Team or Council will appear here soon."
                : "Try clearing your search filter."}
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const expanded = activeId === item.id;
            const num = String(item.display_order).padStart(2, "0");
            const isPdf = item.file_mime_type === "application/pdf";
            const isImage =
              Boolean(item.file_mime_type?.startsWith("image/")) &&
              Boolean(item.file_url);

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-primary/18 bg-soft-white/95 overflow-hidden transition-colors hover:border-primary/35"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveId((prev) => (prev === item.id ? null : item.id))
                  }
                  aria-expanded={expanded}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-xs text-on-surface-muted tabular-nums">
                        {num}
                      </span>
                      <span className="rounded-full bg-warm-sand px-2.5 py-0.5 font-label text-[10px] uppercase text-on-surface-muted">
                        {item.content_format === "file_upload"
                          ? isPdf
                            ? "PDF Document"
                            : "Image"
                          : item.content_format.replace("_", " ")}
                      </span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl text-on-surface">
                      {item.title}
                    </h2>
                    {item.excerpt && (
                      <p className="text-sm text-on-surface-muted text-pretty">
                        {item.excerpt}
                      </p>
                    )}
                  </div>

                  <span
                    aria-hidden="true"
                    className={`h-9 w-9 shrink-0 rounded-full border border-primary/25 flex items-center justify-center text-sm transition-transform duration-200 ${
                      expanded ? "rotate-180 bg-primary text-on-primary border-primary" : ""
                    }`}
                  >
                    ↓
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-primary/12 px-6 py-6 bg-[#FAF7F2]/50 space-y-5">
                    {(item.content_format === "markdown" ||
                      item.content_format === "plain_text") &&
                      item.content && (
                        <PrayerContentRenderer
                          format={item.content_format}
                          content={item.content}
                        />
                      )}

                    {item.content_format === "file_upload" && item.file_url && (
                      <div className="space-y-4">
                        {isImage && (
                          <div className="relative w-full max-w-2xl aspect-[16/10] rounded-xl overflow-hidden border border-primary/15 bg-white">
                            <Image
                              src={item.file_url}
                              alt={item.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 672px"
                              className="object-contain"
                            />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <a
                            href={item.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-label-xs uppercase hover:bg-on-secondary transition-colors"
                          >
                            <span>
                              {isPdf ? "Open / Download PDF ↗" : "Open Image ↗"}
                            </span>
                          </a>
                          {item.file_name && (
                            <span className="text-xs text-on-surface-muted">
                              {item.file_name}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {item.gdrive_url && (
                      <div>
                        <a
                          href={item.gdrive_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white px-5 py-2.5 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors"
                        >
                          Open Google Drive Resource ↗
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Compact Bottom Navigation */}
      <nav
        aria-label="Related resources"
        className="mt-14 pt-8 border-t border-primary/20 flex flex-wrap items-center justify-between gap-4"
      >
        <Link
          href="/prayers"
          className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-soft-white px-5 py-2.5 font-label text-label-xs uppercase text-on-surface hover:bg-warm-sand transition-colors"
        >
          <span>← Prayers of the Church</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-label text-label-xs uppercase text-on-primary hover:bg-on-secondary transition-colors"
        >
          <span>Back to Home</span>
        </Link>
      </nav>
    </main>
  );
}
