"use client";

import { useMemo, useState } from "react";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const SHORT_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function parseIsoDate(value: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function formatReadableDate(isoDate: string): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  return `${parsed.day} ${MONTH_NAMES[parsed.month]} ${parsed.year}`;
}

export function TactileCalendarPicker({
  id,
  value,
  onChange,
  invalid = false,
}: {
  id?: string;
  value: string;
  onChange: (nextDate: string) => void;
  invalid?: boolean;
}) {
  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const initialParsed = parseIsoDate(value);
  const [viewYear, setViewYear] = useState<number>(
    initialParsed?.year ?? today.year
  );
  const [viewMonth, setViewMonth] = useState<number>(
    initialParsed?.month ?? today.month
  );

  const daysGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ...
    const leadingBlanks = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < leadingBlanks; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      className={`rounded-xl border bg-gradient-to-b from-white via-[#FAF7F2] to-[#F2E9DE] p-4 shadow-[0_8px_20px_-10px_rgba(111,78,55,0.22),0_3px_0_0_rgba(111,78,55,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors ${
        invalid ? "border-red-700/60" : "border-primary/20"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-primary/12">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="cms-btn-press inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-white text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.12)] hover:bg-warm-sand cursor-pointer"
          >
            ‹
          </button>
          <span className="min-w-0 sm:min-w-[140px] text-center font-title text-sm font-medium text-on-surface">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="cms-btn-press inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-white text-on-surface shadow-[0_2px_0_0_rgba(111,78,55,0.12)] hover:bg-warm-sand cursor-pointer"
          >
            ›
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setViewYear(today.year);
              setViewMonth(today.month);
              onChange(today.iso);
            }}
            className="cms-btn-press rounded-lg border border-primary/20 bg-white px-2.5 py-1 font-label text-[10px] uppercase tracking-wider text-primary shadow-[0_2px_0_0_rgba(111,78,55,0.1)] hover:bg-warm-sand cursor-pointer"
          >
            Today
          </button>
          <input
            id={id}
            type="date"
            value={value}
            onChange={(e) => {
              const next = e.target.value;
              onChange(next);
              const p = parseIsoDate(next);
              if (p) {
                setViewYear(p.year);
                setViewMonth(p.month);
              }
            }}
            aria-label="Gathering date"
            className="h-8 rounded-lg border border-primary/20 bg-white px-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {SHORT_WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 font-label text-[10px] uppercase tracking-wider text-on-surface-muted"
          >
            {wd}
          </div>
        ))}
        {daysGrid.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={`blank-${idx}`} className="h-9" />;
          }
          const isSelected = value === cell.iso;
          const isToday = today.iso === cell.iso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onChange(cell.iso!)}
              aria-pressed={isSelected}
              aria-label={formatReadableDate(cell.iso)}
              className={`h-9 rounded-lg text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                isSelected
                  ? "bg-primary text-on-primary shadow-[0_3px_0_0_#4a3221,inset_0_1px_0_rgba(255,255,255,0.28)] -translate-y-0.5"
                  : isToday
                  ? "border border-primary/50 bg-white text-primary shadow-[0_2px_0_0_rgba(111,78,55,0.12)] hover:bg-warm-sand"
                  : "border border-transparent bg-white/80 text-on-surface shadow-[0_1px_0_0_rgba(111,78,55,0.08)] hover:border-primary/20 hover:bg-white"
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-primary/10 pt-2.5 text-xs text-on-surface-muted">
        <span>Selected date</span>
        <span className="font-medium text-on-surface">
          {value ? formatReadableDate(value) : "Not selected yet"}
        </span>
      </div>
    </div>
  );
}

interface ParsedTime {
  hour12: number; // 1..12
  minute: number; // 0..59
  period: "AM" | "PM";
}

function parse24hTime(value: string): ParsedTime | null {
  const m = /^(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const h24 = Number(m[1]);
  const minute = Number(m[2]);
  if (h24 < 0 || h24 > 23 || minute < 0 || minute > 59) return null;
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function to24hTime(hour12: number, minute: number, period: "AM" | "PM"): string {
  let h24 = hour12 % 12;
  if (period === "PM") h24 += 12;
  return `${String(h24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function format12hLabel(value: string): string {
  const parsed = parse24hTime(value);
  if (!parsed) return value || "--:--";
  return `${parsed.hour12}:${String(parsed.minute).padStart(2, "0")} ${parsed.period}`;
}

const DIAL_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const DIAL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export function TactileClockPicker({
  id,
  label,
  value,
  onChange,
  invalid = false,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (nextTime: string) => void;
  invalid?: boolean;
}) {
  const [dialMode, setDialMode] = useState<"hour" | "minute">("hour");
  const parsed = parse24hTime(value);
  const activeHour12 = parsed?.hour12 ?? 6;
  const activeMinute = parsed?.minute ?? 0;
  const activePeriod: "AM" | "PM" = parsed?.period ?? "PM";

  const handAngle =
    dialMode === "hour" ? (activeHour12 % 12) * 30 : activeMinute * 6;

  const commitTime = (h12: number, min: number, per: "AM" | "PM") => {
    onChange(to24hTime(h12, min, per));
  };

  const dialItems = dialMode === "hour" ? DIAL_HOURS : DIAL_MINUTES;

  return (
    <div
      className={`rounded-xl border bg-gradient-to-b from-white via-[#FAF7F2] to-[#F2E9DE] p-4 shadow-[0_8px_20px_-10px_rgba(111,78,55,0.22),0_3px_0_0_rgba(111,78,55,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors ${
        invalid ? "border-red-700/60" : "border-primary/20"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-primary/12">
        <div>
          <span className="block font-label text-[10px] uppercase tracking-wider text-on-surface-muted">
            {label}
          </span>
          <span className="mt-0.5 block font-title text-lg font-medium text-on-surface">
            {value ? format12hLabel(value) : "Select time"}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-primary/20 bg-white p-0.5 shadow-[inset_0_1px_2px_rgba(111,78,55,0.08)]">
          {(["AM", "PM"] as const).map((periodOption) => {
            const isActive = activePeriod === periodOption && Boolean(value);
            return (
              <button
                key={periodOption}
                type="button"
                onClick={() =>
                  commitTime(activeHour12, activeMinute, periodOption)
                }
                aria-pressed={isActive}
                className={`rounded-md px-2.5 py-1 font-label text-[11px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-primary text-on-primary shadow-[0_2px_0_0_#4a3221]"
                    : "text-on-surface-muted hover:text-on-surface"
                }`}
              >
                {periodOption}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode tabs */}
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setDialMode("hour")}
          className={`rounded-lg px-3 py-1 font-label text-[11px] uppercase tracking-wider transition-all cursor-pointer ${
            dialMode === "hour"
              ? "bg-primary text-on-primary shadow-[0_2px_0_0_#4a3221]"
              : "border border-primary/20 bg-white text-on-surface-muted hover:text-on-surface"
          }`}
        >
          Hours
        </button>
        <button
          type="button"
          onClick={() => setDialMode("minute")}
          className={`rounded-lg px-3 py-1 font-label text-[11px] uppercase tracking-wider transition-all cursor-pointer ${
            dialMode === "minute"
              ? "bg-primary text-on-primary shadow-[0_2px_0_0_#4a3221]"
              : "border border-primary/20 bg-white text-on-surface-muted hover:text-on-surface"
          }`}
        >
          Minutes
        </button>
      </div>

      {/* 3D Tactile Clock Dial */}
      <div className="mt-4 flex justify-center">
        <div
          className="relative h-44 w-44 rounded-full border border-primary/20 bg-gradient-to-b from-[#FFFFFF] to-[#EDE3D8] shadow-[inset_0_3px_8px_rgba(111,78,55,0.12),0_6px_14px_-6px_rgba(111,78,55,0.22)]"
          role="group"
          aria-label={`${label} clock dial`}
        >
          {/* Rotating clock hand */}
          {value && (
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 h-[60px] w-0.5 origin-bottom -translate-x-1/2 -translate-y-full rounded-full bg-primary/75 transition-transform duration-200"
              style={{ transform: `translate(-50%, -100%) rotate(${handAngle}deg)` }}
            />
          )}
          {/* Center pivot */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-sm" />

          {dialItems.map((item, index) => {
            const angleRad = ((index * 30 - 90) * Math.PI) / 180;
            const radius = 66;
            const x = 88 + radius * Math.cos(angleRad);
            const y = 88 + radius * Math.sin(angleRad);
            const isSelected =
              Boolean(value) &&
              (dialMode === "hour"
                ? item === activeHour12
                : item === activeMinute);

            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  if (dialMode === "hour") {
                    commitTime(item, activeMinute, activePeriod);
                    setDialMode("minute");
                  } else {
                    commitTime(activeHour12, item, activePeriod);
                  }
                }}
                style={{ left: `${x}px`, top: `${y}px` }}
                aria-label={
                  dialMode === "hour"
                    ? `${item} o'clock`
                    : `${String(item).padStart(2, "0")} minutes`
                }
                aria-pressed={isSelected}
                className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                  isSelected
                    ? "bg-primary text-on-primary shadow-[0_3px_0_0_#4a3221]"
                    : "bg-white/85 text-on-surface shadow-[0_1px_2px_rgba(111,78,55,0.12)] hover:bg-warm-sand"
                }`}
              >
                {dialMode === "minute"
                  ? String(item).padStart(2, "0")
                  : item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct keyboard-accessible time input */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-primary/10 pt-3">
        <label
          htmlFor={id}
          className="text-xs text-on-surface-muted"
        >
          Exact time
        </label>
        <input
          id={id}
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 rounded-lg border border-primary/20 bg-white px-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>
    </div>
  );
}
