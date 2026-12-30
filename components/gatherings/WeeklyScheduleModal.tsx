import { WEEKLY_SCHEDULE } from "@/data/gatherings/data";
import type { WeeklyScheduleDay } from "@/data/gatherings/types";

interface WeeklyScheduleModalProps {
  open: boolean;
  onClose: () => void;
  weeklySchedule?: WeeklyScheduleDay[];
}

export function WeeklyScheduleModal({
  open,
  onClose,
  weeklySchedule = WEEKLY_SCHEDULE,
}: WeeklyScheduleModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-schedule-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-secondary/35 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-deck bg-warm-off-white border border-primary/25 p-6 sm:p-10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-primary/25 pb-gutter-md">
          <div>
            <span className="font-label text-label-xs uppercase text-on-surface-muted">
              WEEKLY SCHEDULE · MONDAY – SUNDAY
            </span>
            <h3
              id="weekly-schedule-title"
              className="mt-1 font-display text-headline-lg text-on-surface"
            >
              Gathering Calendar
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule"
            className="w-10 h-10 rounded-full border border-primary/35 flex items-center justify-center text-on-surface hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="mt-gutter-lg divide-y divide-primary/20">
          {weeklySchedule.map((day) => (
            <div
              key={day.day}
              className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
            >
              <div className="sm:col-span-3">
                <span className="font-label text-label-xs uppercase text-on-surface-muted">
                  {day.shortDay}
                </span>
                <p className="font-title text-title-md text-on-surface">
                  {day.day}
                </p>
              </div>
              <div className="sm:col-span-9 flex flex-col gap-3">
                {day.gatherings.length === 0 ? (
                  <p className="font-body text-body-xs italic text-on-surface-muted py-2">
                    No scheduled gatherings
                  </p>
                ) : (
                  day.gatherings.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-card bg-white/60 border border-primary/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-body text-body-sm font-medium text-on-surface">
                          {item.title}
                        </p>
                        <p className="font-meta text-meta-sm text-on-surface-muted">
                          {item.team} · {item.location}
                        </p>
                      </div>
                      <span className="font-label text-label-xs uppercase text-on-surface tabular-nums">
                        {item.time}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
