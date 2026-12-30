"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SkeletonHandoff } from "@/components/motion/SkeletonHandoff";
import { MapPinIcon, PhoneIcon } from "@/components/ui/Icons";
import type { TeamPageData } from "@/data/teams/types";

function RepeatIcon({ className = "" }: { className?: string }) {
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
      className={className}
    >
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

function SearchIcon({ className = "" }: { className?: string }) {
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
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function MessageCircleIcon({ className = "" }: { className?: string }) {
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
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

function LinkChainIcon({ className = "" }: { className?: string }) {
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
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function CalendarPlusIcon({ className = "" }: { className?: string }) {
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
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      <path d="M10 16h4" />
      <path d="M12 14v4" />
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
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function TeamPageView({ data }: { data: TeamPageData }) {
  const [unitQuery, setUnitQuery] = useState("");
  const [selectedUnitIdx, setSelectedUnitIdx] = useState(data.defaultUnitIdx);
  const [memberFilter, setMemberFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");
  const [sharedUnitIdx, setSharedUnitIdx] = useState<string | null>(null);
  const [addedUnitIcs, setAddedUnitIcs] = useState<Record<string, boolean>>({});
  const [showAllMembers, setShowAllMembers] = useState(false);

  const filteredUnits = useMemo(() => {
    const q = unitQuery.trim().toLowerCase();
    if (!q) return data.units;
    return data.units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) || u.area.toLowerCase().includes(q)
    );
  }, [data.units, unitQuery]);

  const activeUnit = useMemo(() => {
    return (
      data.units.find((u) => u.idx === selectedUnitIdx) ??
      data.units[0]
    );
  }, [data.units, selectedUnitIdx]);

  const filteredCoreMembers = useMemo(() => {
    const base =
      memberFilter === "all"
        ? data.coreMembers
        : data.coreMembers.filter((m) => m.group === memberFilter);
    return showAllMembers ? base : base.slice(0, 12);
  }, [data.coreMembers, memberFilter, showAllMembers]);

  const filteredRecentActivities = useMemo(() => {
    if (activityFilter === "all") return data.recentActivities;
    return data.recentActivities.filter((a) => a.group === activityFilter);
  }, [data.recentActivities, activityFilter]);

  const handleShareUnit = async (idx: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
      }
      setSharedUnitIdx(idx);
      window.setTimeout(() => setSharedUnitIdx(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadUnitIcs = () => {
    if (!activeUnit) return;
    setAddedUnitIcs((prev) => ({ ...prev, [activeUnit.idx]: true }));
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:${activeUnit.name} Prayer Gathering — ${data.fullName}`,
      "DTSTART:20261217T163000",
      "DTEND:20261217T173000",
      `LOCATION:${activeUnit.venue}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeUnit.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <SkeletonHandoff>
      <main className="w-full max-w-[1440px] mx-auto">
      {/* 1. TEAM HERO */}
      <section className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-10 md:pt-14">
        <nav
          aria-label="Breadcrumb"
          className="font-label text-label-sm text-on-surface-muted flex flex-wrap items-center gap-gutter-sm"
        >
          <Link href="/" className="hover:text-on-surface transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href="/#ministries"
            className="hover:text-on-surface transition-colors"
          >
            Our Teams
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-on-surface">{data.fullName}</span>
        </nav>

        <div className="mt-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-gutter-lg items-center">
          {/* LEFT */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              TEAM {data.num} OF {data.totalTeams} · {data.categoryLabel}
            </span>

            <div className="mt-gutter-md relative">
              <div
                className="sculpted-team-num text-[112px] sm:text-[140px] lg:text-[160px] select-none tabular-nums"
                aria-hidden="true"
              >
                {data.num}
              </div>
              <h1 className="-mt-8 sm:-mt-12 font-display text-[clamp(2.5rem,5vw,3.375rem)] leading-[1.1] tracking-[-1px] text-on-surface relative z-10">
                {data.namePrefix}{" "}
                <em className="italic">{data.nameEmphasis}</em>
              </h1>
            </div>

            <p className="mt-gutter-lg font-body text-body-lg text-on-surface max-w-[480px] text-pretty">
              {data.tagline}
            </p>

            <div className="mt-gutter-xl flex flex-wrap items-center gap-gutter-lg">
              <a
                href="#join-team"
                className="h-12 px-gutter-lg rounded-xl bg-primary text-on-primary font-label text-label-md uppercase inline-flex items-center gap-gutter-sm hover:bg-on-secondary transition-colors"
              >
                <span>{data.joinCtaLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
              <a
                href="#our-units"
                className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
              >
                {data.secondaryCtaLabel}
              </a>
            </div>
          </div>

          {/* RIGHT */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
            <svg
              className="pointer-events-none absolute -top-10 -right-10 w-64 h-64 z-0 hidden sm:block"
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
            <div className="relative z-10 w-full max-w-[540px] h-[420px] sm:h-[540px] lg:h-[620px] rounded-3xl overflow-hidden">
              <Image
                src={data.heroImageSrc}
                alt={data.heroImageAlt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 540px"
                className="editorial-photo object-cover"
              />
            </div>
          </div>
        </div>

        {/* FACT STRIP */}
        <div className="mt-12 lg:mt-14 border-t border-b border-primary/30 py-gutter-lg grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-y-0 lg:divide-x lg:divide-primary/25">
          {data.facts.map((fact, idx) => (
            <div
              key={fact.label}
              className={
                idx === 0
                  ? "pr-gutter-lg"
                  : idx === data.facts.length - 1
                    ? "lg:pl-gutter-lg"
                    : "lg:px-gutter-lg"
              }
            >
              <div className="font-display text-[36px] sm:text-display-md text-on-surface tabular-nums">
                {fact.value}
              </div>
              <div className="mt-gutter-xs font-label text-label-xs uppercase text-on-surface-muted">
                {fact.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. STICKY IN-PAGE NAV */}
      <div className="sticky top-0 z-30 sticky-subnav mt-10 border-b border-primary/25 px-5 md:px-12 lg:px-16 xl:px-[120px] py-gutter-md flex items-center justify-between gap-gutter-lg">
        <span className="font-title text-title-md text-on-surface shrink-0">
          {data.fullName}
        </span>

        <nav
          aria-label="In-page navigation"
          className="hidden md:flex items-center gap-gutter-lg font-label text-label-sm uppercase overflow-x-auto no-scrollbar"
        >
          <a
            href="#about-team"
            className="text-on-surface-muted hover:text-on-surface pb-0.5 whitespace-nowrap"
          >
            About
          </a>
          <a
            href="#leadership"
            className="text-on-surface-muted hover:text-on-surface pb-0.5 whitespace-nowrap"
          >
            Leadership
          </a>
          <a
            href="#our-units"
            className="text-on-surface border-b-2 border-primary pb-0.5 whitespace-nowrap"
          >
            {data.unitsNavLabel}
          </a>
          <a
            href="#core-members"
            className="text-on-surface-muted hover:text-on-surface pb-0.5 whitespace-nowrap"
          >
            Members
          </a>
          <a
            href="#activities"
            className="text-on-surface-muted hover:text-on-surface pb-0.5 whitespace-nowrap"
          >
            Activities
          </a>
          <a
            href="#join-team"
            className="text-on-surface-muted hover:text-on-surface pb-0.5 whitespace-nowrap"
          >
            Join
          </a>
        </nav>

        <a
          href="#join-team"
          className="px-gutter-md py-gutter-sm rounded-lg bg-primary text-on-primary font-label text-label-sm uppercase hover:bg-on-secondary transition-colors shrink-0"
        >
          JOIN ↗
        </a>
      </div>

      {/* 3. ABOUT THE TEAM */}
      <section
        id="about-team"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div className="border-t border-primary/30 pt-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            01 — ABOUT
          </span>
        </div>

        <div className="mt-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
          <div className="lg:col-span-6">
            <h2 className="font-headline text-headline-lg text-on-surface text-balance">
              {data.aboutHeadlinePrefix}{" "}
              <em className="italic">{data.aboutHeadlineEmphasis}</em>{" "}
              {data.aboutHeadlineSuffix}
            </h2>
          </div>

          <div className="lg:col-span-5 lg:col-start-8 flex flex-col gap-gutter-md">
            {data.aboutParagraphs.map((para, idx) => (
              <p
                key={idx}
                className={`font-body text-body-sm text-pretty ${
                  idx === 0 ? "text-on-surface" : "text-on-surface-muted"
                }`}
              >
                {para}
              </p>
            ))}

            <div className="mt-gutter-md">
              <span className="font-label text-label-xs uppercase text-on-surface-muted block pb-gutter-sm">
                WHAT WE DO
              </span>
              <div className="border-t border-primary/25 divide-y divide-primary/25 border-b">
                {data.whatWeDo.map((item) => (
                  <div
                    key={item.num}
                    className="py-gutter-md flex items-baseline gap-gutter-md"
                  >
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {item.num}
                    </span>
                    <span className="font-body text-body-sm text-on-surface">
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. TEAM LEADERSHIP */}
      <section
        id="leadership"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div className="border-t border-primary/30 pt-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            02 — LEADERSHIP
          </span>
          <h2 className="mt-gutter-lg font-headline text-headline-lg text-on-surface">
            Who leads us
          </h2>
        </div>

        <div className="mt-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-gutter-lg">
          {data.leaders.map((leader) => (
            <div
              key={leader.role}
              className="flex flex-col sm:flex-row items-start gap-gutter-lg"
            >
              <div
                className="w-[140px] h-[175px] sm:w-[200px] sm:h-[250px] rounded-card bg-warm-sand shrink-0 overflow-hidden"
                aria-hidden="true"
              >
                <svg className="w-full h-full" viewBox="0 0 200 250" fill="none">
                  <rect width="200" height="250" fill="#EDE3D8" />
                  <circle cx="100" cy="92" r="36" fill="#D9CBBF" />
                  <path
                    d="M36 250C36 196 64.6 160 100 160C135.4 160 164 196 164 250H36Z"
                    fill="#D9CBBF"
                  />
                </svg>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-sm uppercase text-on-surface-muted">
                  {leader.role}
                </span>
                <h3 className="mt-gutter-xs font-headline text-headline-md text-on-surface">
                  {leader.name}
                </h3>
                <p className="mt-gutter-xs font-body text-body-xs italic text-on-surface-muted">
                  {leader.note}
                </p>
                <div className="mt-gutter-md flex flex-col gap-gutter-sm">
                  <a
                    href={leader.phoneHref}
                    className="group inline-flex items-center gap-gutter-sm font-body text-body-xs text-on-surface hover:underline decoration-primary/60 underline-offset-4"
                  >
                    <PhoneIcon className="text-on-surface-muted group-hover:text-on-surface shrink-0" />
                    <span className="tabular-nums">{leader.phoneDisplay}</span>
                  </a>
                  <a
                    href={leader.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-gutter-sm font-body text-body-xs text-on-surface hover:underline decoration-primary/60 underline-offset-4"
                  >
                    <MessageCircleIcon className="text-on-surface-muted group-hover:text-on-surface shrink-0" />
                    <span>WhatsApp ↗</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. UNITS / COLLEGES DIRECTORY + STICKY DETAIL PANEL */}
      <section
        id="our-units"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div className="border-t border-primary/30 pt-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            {data.unitsSectionEyebrow}
          </span>
          <h2 className="mt-gutter-lg font-display text-[clamp(2.25rem,4.5vw,3.375rem)] leading-[1.1] text-on-surface">
            {data.unitsSectionTitlePrefix}{" "}
            <em className="italic">{data.unitsSectionTitleEmphasis}</em>
          </h2>
          <p className="mt-gutter-sm font-body text-body-sm text-on-surface-muted max-w-[480px]">
            {data.unitsSectionSubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
          {/* LEFT: UNIT INDEX */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-gutter-sm border-b border-primary/30 focus-within:border-primary pb-gutter-sm mb-gutter-md">
              <SearchIcon className="text-on-surface-muted shrink-0" />
              <label htmlFor="unit-search" className="sr-only">
                {data.unitsSearchPlaceholder}
              </label>
              <input
                id="unit-search"
                type="text"
                value={unitQuery}
                onChange={(e) => setUnitQuery(e.target.value)}
                placeholder={data.unitsSearchPlaceholder}
                className="w-full bg-transparent border-0 p-0 font-body text-body-xs text-on-surface placeholder:text-on-surface-muted focus:ring-0 focus:outline-none"
              />
            </div>

            <div className="divide-y divide-primary/20">
              {filteredUnits.map((unit) => {
                const isSelected = activeUnit?.idx === unit.idx;
                return (
                  <button
                    key={unit.idx}
                    type="button"
                    onClick={() => setSelectedUnitIdx(unit.idx)}
                    className={`w-full text-left py-4 px-gutter-md flex items-center justify-between gap-gutter-sm transition-colors cursor-pointer group ${
                      isSelected
                        ? "rounded-xl bg-warm-sand/75 border-l-2 border-primary"
                        : "hover:bg-pale-lavender/45"
                    }`}
                  >
                    <div className="flex items-baseline gap-gutter-md min-w-0">
                      <span
                        className={`font-label text-label-sm tabular-nums ${
                          isSelected
                            ? "text-on-surface"
                            : "text-on-surface-muted"
                        }`}
                      >
                        {unit.idx}
                      </span>
                      <div
                        className={`min-w-0 transition-transform ${
                          !isSelected ? "group-hover:translate-x-1" : ""
                        }`}
                      >
                        <div className="font-title text-title-md text-on-surface">
                          {unit.name}
                        </div>
                        <div className="mt-0.5 font-meta text-meta-sm text-on-surface-muted">
                          {unit.area}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-gutter-md shrink-0 text-right">
                      <div>
                        <div className="inline-flex items-center gap-1 font-meta text-meta-sm text-on-surface">
                          <RepeatIcon />
                          <span>{unit.shortSchedule}</span>
                        </div>
                        <div className="font-label text-label-xs text-on-surface-muted">
                          {unit.membersCount} members
                        </div>
                      </div>
                      {isSelected ? (
                        <span
                          className="w-2 h-2 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="text-on-surface-muted" aria-hidden="true">
                          ›
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {filteredUnits.length === 0 && (
                <p className="py-6 font-body text-body-xs italic text-on-surface-muted">
                  No matching groups found.
                </p>
              )}
            </div>
          </div>

          {/* RIGHT: STICKY DETAIL PANEL */}
          {activeUnit && (
            <div className="lg:col-span-7 lg:sticky lg:top-20">
              <div className="relative college-glass rounded-deck p-6 sm:p-gutter-xl overflow-hidden flex flex-col gap-gutter-lg">
                <svg
                  className="pointer-events-none absolute -top-20 -right-20 w-72 h-72"
                  viewBox="0 0 280 280"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="140"
                    cy="140"
                    r="76"
                    stroke="#6F4E37"
                    strokeOpacity="0.08"
                    strokeWidth="1"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="112"
                    stroke="#6F4E37"
                    strokeOpacity="0.06"
                    strokeWidth="1"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="138"
                    stroke="#6F4E37"
                    strokeOpacity="0.045"
                    strokeWidth="1"
                  />
                </svg>

                {/* PANEL HEADER */}
                <div className="relative z-10 flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex items-baseline gap-gutter-md">
                    <span className="sculpted-team-num-sm tabular-nums select-none">
                      {activeUnit.idx}
                    </span>
                    <div>
                      <h3 className="font-headline text-headline-lg text-on-surface">
                        {activeUnit.name}
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-gutter-xs font-body text-body-xs text-on-surface-muted">
                        <MapPinIcon />
                        <span>{activeUnit.area}, Kerala</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-md shrink-0 pt-2">
                    <a
                      href="https://instagram.com/jesusyouthpala"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary"
                    >
                      Instagram ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => handleShareUnit(activeUnit.idx)}
                      className="inline-flex items-center gap-1 font-label text-label-sm uppercase text-on-surface-muted hover:text-on-surface cursor-pointer"
                    >
                      <LinkChainIcon />
                      <span>
                        {sharedUnitIdx === activeUnit.idx ? "Copied" : "Share"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* COORDINATORS */}
                <div className="relative z-10 border-t border-primary/20 pt-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
                  {activeUnit.coordinators.map((coord) => (
                    <div
                      key={coord.role}
                      className="flex items-center gap-gutter-md"
                    >
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-warm-sand ring-2 ring-soft-white shrink-0 flex items-center justify-center font-title text-title-md text-on-surface">
                        {coord.initials}
                      </div>
                      <div>
                        <span className="font-label text-label-xs uppercase text-on-surface-muted">
                          {coord.role}
                        </span>
                        <div className="font-title text-title-md text-on-surface">
                          {coord.name}
                        </div>
                        <a
                          href={coord.phoneHref}
                          className="font-meta text-meta-sm text-on-surface-muted hover:text-on-surface tabular-nums"
                        >
                          {coord.phoneDisplay}
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {/* WEEKLY PRAYER GATHERING */}
                <div className="relative z-10 bg-warm-sand/75 rounded-2xl p-gutter-lg">
                  <div className="inline-flex items-center gap-gutter-xs font-label text-label-xs uppercase text-on-surface-muted">
                    <RepeatIcon />
                    <span>WEEKLY PRAYER GATHERING</span>
                  </div>
                  <div className="mt-gutter-xs font-headline text-headline-md text-on-surface">
                    {activeUnit.fullSchedule}
                  </div>
                  <div className="font-meta text-meta-sm text-on-surface-muted">
                    {activeUnit.until}
                  </div>

                  <div className="mt-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                    <div className="inline-flex items-center gap-gutter-sm font-body text-body-xs text-on-surface">
                      <MapPinIcon className="text-on-surface-muted shrink-0" />
                      <span>{activeUnit.venue}</span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${activeUnit.directionsQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-on-surface-muted hover:text-on-surface ml-1"
                      >
                        Directions ↗
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadUnitIcs}
                      className="inline-flex items-center gap-gutter-xs font-meta text-meta-sm text-on-surface hover:underline decoration-primary/50 underline-offset-4 cursor-pointer"
                    >
                      <CalendarPlusIcon />
                      <span>
                        {addedUnitIcs[activeUnit.idx]
                          ? "Added (.ics)"
                          : "Add to calendar"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* MEMBERS */}
                <div className="relative z-10 border-t border-primary/20 pt-gutter-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-xs uppercase text-on-surface-muted">
                      MEMBERS · {activeUnit.membersCount}
                    </span>
                    <a
                      href="#core-members"
                      className="font-label text-label-xs uppercase text-on-surface border-b border-primary/40 pb-0.5"
                    >
                      View all {activeUnit.membersCount} members ↓
                    </a>
                  </div>

                  <div className="mt-gutter-md grid grid-cols-1 sm:grid-cols-2 gap-x-gutter-lg gap-y-gutter-sm font-body text-body-xs text-on-surface">
                    {activeUnit.members.map((m) => (
                      <div
                        key={m.name}
                        className="flex items-center gap-gutter-sm"
                      >
                        <span className="w-7 h-7 rounded-full bg-warm-sand flex items-center justify-center font-label text-label-xs shrink-0">
                          {m.initials}
                        </span>
                        <span>{m.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PANEL FOOTER CTA */}
                <div className="relative z-10 pt-gutter-sm flex flex-col items-center gap-gutter-xs">
                  <a
                    href="#join-team"
                    className="w-full h-14 rounded-xl bg-primary text-on-primary font-label text-label-md uppercase flex items-center justify-center gap-gutter-sm hover:bg-on-secondary transition-colors"
                  >
                    <span>{data.unitsJoinCtaLabel}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                  <span className="font-meta text-meta-sm text-on-surface-muted">
                    Message the coordinator to get started
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. CORE TEAM MEMBERS */}
      <section
        id="core-members"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div className="border-t border-primary/30 pt-gutter-md flex items-center justify-between">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            04 — MEMBERS
          </span>
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            {data.coreMembersTotalLabel}
          </span>
        </div>

        <div className="mt-gutter-lg flex flex-wrap items-end justify-between gap-gutter-lg">
          <h2 className="font-headline text-headline-lg text-on-surface">
            The people behind the team
          </h2>

          <div className="relative">
            <label htmlFor="member-group-filter" className="sr-only">
              Filter members
            </label>
            <select
              id="member-group-filter"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="bg-transparent border-0 border-b border-primary/35 pr-6 py-1 font-body text-body-xs text-on-surface appearance-none focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">All groups</option>
              {data.memberFilterOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-on-surface-muted" />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-gutter-lg gap-y-10">
          {filteredCoreMembers.map((member) => (
            <div
              key={`${member.name}-${member.group}`}
              className="flex flex-col items-center text-center"
            >
              <div className="w-24 h-24 rounded-full bg-warm-sand ring-2 ring-soft-white flex items-center justify-center font-headline text-title-md text-on-surface">
                {member.initials}
              </div>
              <div className="mt-gutter-sm font-meta text-meta-md font-medium text-on-surface">
                {member.name}
              </div>
              <div className="font-label text-label-xs text-on-surface-muted">
                {member.group}
              </div>
            </div>
          ))}
        </div>

        {data.coreMembers.length > 12 && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllMembers((v) => !v)}
              className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors cursor-pointer"
            >
              {showAllMembers
                ? "SHOW FEWER MEMBERS ↑"
                : `VIEW ALL ${data.coreMembersTotalLabel} ↓`}
            </button>
          </div>
        )}
      </section>

      {/* 7. ACTIVITIES BY THE TEAM */}
      <section
        id="activities"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div className="border-t border-primary/30 pt-gutter-md">
          <span className="font-label text-label-sm uppercase text-on-surface-muted">
            05 — ACTIVITIES
          </span>
        </div>

        <div className="mt-gutter-lg flex flex-wrap items-end justify-between gap-gutter-lg">
          <h2 className="font-display text-[clamp(2.25rem,4.5vw,3.375rem)] leading-[1.1] text-on-surface">
            What we’ve been <em className="italic">up to</em>
          </h2>

          <div className="flex flex-wrap items-center gap-6 md:gap-gutter-xl pb-1">
            <div className="relative">
              <label htmlFor="activity-group-filter" className="sr-only">
                Filter activities
              </label>
              <select
                id="activity-group-filter"
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                className="bg-transparent border-0 border-b border-primary/35 pr-6 py-1 font-body text-body-xs text-on-surface appearance-none focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="all">All groups</option>
                {data.memberFilterOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-on-surface-muted" />
            </div>

            <Link
              href="/#activities"
              className="font-label text-label-md uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary transition-colors"
            >
              VIEW ALL ACTIVITIES ↗
            </Link>
          </div>
        </div>

        {/* COMING UP */}
        <div className="mt-12">
          <div className="flex items-center gap-gutter-md pb-gutter-md">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              COMING UP
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-center">
            <div className="lg:col-span-7 overflow-hidden rounded-card relative aspect-video">
              <Image
                src={data.upcomingActivity.imageSrc}
                alt={data.upcomingActivity.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 700px"
                className="editorial-photo object-cover rounded-card"
              />
            </div>

            <div className="lg:col-span-4 lg:col-start-9 flex flex-col items-start">
              <div className="font-display text-display-sm text-on-surface tabular-nums">
                {data.upcomingActivity.dateBig}
              </div>
              <div className="font-label text-label-sm uppercase text-on-surface-muted">
                {data.upcomingActivity.monthYear}
              </div>
              <h3 className="mt-gutter-lg font-headline text-headline-md text-on-surface">
                {data.upcomingActivity.title}
              </h3>
              <p className="mt-gutter-xs font-body text-body-xs text-on-surface-muted">
                {data.upcomingActivity.meta}
              </p>
              <p className="mt-gutter-xs font-meta text-meta-sm text-on-surface-muted">
                {data.upcomingActivity.countdown}
              </p>
              <Link
                href="/#activities"
                className="mt-gutter-lg font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary"
              >
                DETAILS ↗
              </Link>
            </div>
          </div>
        </div>

        {/* RECENTLY */}
        <div className="mt-16 lg:mt-20">
          <div className="flex items-center gap-gutter-md pb-gutter-lg">
            <span className="w-8 h-[1px] bg-primary" aria-hidden="true" />
            <span className="font-label text-label-sm uppercase text-on-surface">
              RECENTLY
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-start">
            {filteredRecentActivities.map((act) => (
              <article
                key={act.id}
                className={`lg:col-span-3 activity-card ${
                  act.staggered ? "lg:mt-12" : ""
                }`}
              >
                <div
                  className={`overflow-hidden rounded-card relative ${
                    act.aspect === "4/5" ? "aspect-[4/5]" : "aspect-square"
                  }`}
                >
                  <Image
                    src={act.imageSrc}
                    alt={act.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
                    className="recent-photo-muted object-cover rounded-card"
                  />
                </div>
                <div className="mt-gutter-md">
                  <span className="font-label text-label-xs uppercase text-on-surface-muted">
                    {act.heldDate}
                  </span>
                  <h4 className="mt-1 font-title text-title-md text-on-surface">
                    {act.title}
                  </h4>
                  <p className="mt-1 font-meta text-meta-sm text-on-surface-muted">
                    {act.group}
                  </p>
                  <Link
                    href="/gallery"
                    className="mt-2 inline-block font-label text-label-xs uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary"
                  >
                    GALLERY ↗
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. JOIN THE TEAM */}
      <section
        id="join-team"
        className="scroll-mt-20 px-5 md:px-12 lg:px-16 xl:px-[120px] pt-16 lg:pt-24"
      >
        <div
          className="border-t border-b border-primary/30 py-12 lg:py-16 px-6 sm:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-gutter-lg items-center"
          style={{
            background:
              "linear-gradient(135deg, rgba(229, 228, 226, 0.38) 0%, rgba(255, 255, 255, 0.45) 100%)",
          }}
        >
          <div className="lg:col-span-6">
            <span className="font-label text-label-sm uppercase text-on-surface-muted">
              06 — JOIN
            </span>
            <h2 className="mt-gutter-md font-display text-[clamp(2.25rem,4.5vw,3.375rem)] leading-[1.1] text-on-surface text-balance">
              {data.joinHeadlinePrefix}{" "}
              <em className="italic">{data.joinHeadlineEmphasis}</em>
            </h2>
          </div>

          <div className="lg:col-span-5 lg:col-start-8 flex flex-col gap-gutter-lg">
            <div className="divide-y divide-primary/20 border-t border-b border-primary/20">
              {data.joinSteps.map((step) => (
                <div
                  key={step.num}
                  className="py-gutter-sm flex items-baseline gap-gutter-md"
                >
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {step.num}
                  </span>
                  <span className="font-body text-body-sm text-on-surface">
                    {step.text}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start gap-gutter-md">
              <a
                href="#our-units"
                className="h-14 px-gutter-xl rounded-xl bg-primary text-on-primary font-label text-label-md uppercase inline-flex items-center gap-gutter-sm hover:bg-on-secondary transition-colors"
              >
                <span>{data.joinCtaLabel}</span>
                <span aria-hidden="true">↗</span>
              </a>
              <Link
                href="/calendar"
                className="font-label text-label-sm uppercase text-on-surface border-b border-primary/40 pb-0.5 hover:border-primary"
              >
                Weekly schedule for all teams ↗
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. PREVIOUS / NEXT TEAM NAVIGATION */}
      <section className="px-5 md:px-12 lg:px-16 xl:px-[120px] pt-12 lg:pt-16 pb-16">
        <div className="border-t border-b border-primary/30 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-primary/30">
          <Link
            href={data.prevTeam.href}
            className="zebra-sweep-cell py-8 sm:py-10 sm:pr-gutter-xl flex flex-col items-start group"
          >
            <div className="zebra-sweep-overlay" aria-hidden="true" />
            <span className="relative z-10 font-label text-label-xs uppercase text-on-surface-muted">
              ← PREVIOUS TEAM
            </span>
            <span className="relative z-10 mt-gutter-sm font-headline text-headline-md text-on-surface group-hover:translate-x-1 transition-transform">
              {data.prevTeam.label}
            </span>
          </Link>

          <Link
            href={data.nextTeam.href}
            className="zebra-sweep-cell py-8 sm:py-10 sm:pl-gutter-xl flex flex-col items-start sm:items-end sm:text-right group"
          >
            <div className="zebra-sweep-overlay" aria-hidden="true" />
            <span className="relative z-10 font-label text-label-xs uppercase text-on-surface-muted">
              NEXT TEAM →
            </span>
            <span className="relative z-10 mt-gutter-sm font-headline text-headline-md text-on-surface group-hover:-translate-x-1 transition-transform">
              {data.nextTeam.label}
            </span>
          </Link>
        </div>
      </section>
      </main>
    </SkeletonHandoff>
  );
}
