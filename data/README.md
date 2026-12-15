# Site Data Directory (`data/`)

All structured content for **Jesus Youth Pala** lives here. Every folder follows a consistent **`types.ts` + `data.ts`** pattern so content updates are easy to find and type-safe.

## Folder Structure

```text
data/
├── README.md
├── teams/
│   ├── types.ts                  # Shared TypeScript types for team pages & landing cards
│   ├── data.ts                   # Aggregates ALL_TEAMS and derives TEAMS_DATA for the landing page
│   ├── zonal-council/data.ts
│   ├── campus-team/data.ts
│   ├── parish-team/data.ts
│   ├── teens-team/data.ts
│   ├── music-team/data.ts
│   ├── intercession-team/data.ts
│   ├── formation-team/data.ts
│   └── mission-team/data.ts
├── gatherings/
│   ├── types.ts                  # Types for weekly calendar, modal schedule & landing cards
│   └── data.ts                   # Single source of truth (WEEKLY_CALENDAR_DAYS) + derived landing exports & ICS helpers
├── pillars/
│   ├── types.ts                  # Types for the 6 Pillars (landing & /pillars)
│   └── data.ts
├── events/
│   ├── types.ts                  # Types for Upcoming & Recent Activities
│   └── data.ts
├── prayer/
│   ├── types.ts                  # Types for Prayer Intentions & Church Prayers
│   └── data.ts
└── navigation/
    ├── types.ts                  # Types for Hero / Header navigation
    └── data.ts
```

---

## Single Sources of Truth

### 1. Teams (`data/teams/`)
Each team has its own file at `data/teams/<team-slug>/data.ts` exporting `TEAM_DATA`.

- **Updating a team** (leaders, coordinators, units/colleges, members, activities, or tagline) in `data/teams/<team-slug>/data.ts` automatically updates:
  - The dedicated team page at `/teams/<team-slug>`
  - The **Teams** section on the landing page (`TEAMS_DATA` in `data/teams/data.ts` derives the team name, category, coordinator name & initials, and link directly from each team's `TEAM_DATA`).
- Optional fields on `TeamPageData`:
  - `cardDescription`: custom short summary for the landing page card (falls back to `tagline`).
  - `tintClass`: glass card tint class for the landing page card.

### 2. Gatherings & Weekly Calendar (`data/gatherings/`)
`WEEKLY_CALENDAR_DAYS` in `data/gatherings/data.ts` is the single source of truth for all weekly and special gatherings.

- **Updating a gathering** (time, venue, team, contact, `isNext`, or `cancelledNote`) in `data/gatherings/data.ts` automatically updates:
  - The full **Gathering Calendar** at `/calendar`
  - The **Weekly Schedule Modal** (`WEEKLY_SCHEDULE`, derived from `WEEKLY_CALENDAR_DAYS`)
  - The **Gatherings** section on the landing page:
    - `FEATURED_GATHERING` (derived from the gathering marked `isNext: true`)
    - `UPCOMING_GATHERINGS` (the next 3 chronological non-cancelled weekly gatherings following the featured gathering)

---

## Common Edits

1. **Change a team coordinator or unit**: Edit `data/teams/<team-slug>/data.ts`.
2. **Add, reschedule, or cancel a weekly gathering**: Edit `WEEKLY_CALENDAR_DAYS` in `data/gatherings/data.ts`.
3. **Update upcoming or recent events**: Edit `data/events/data.ts`.
4. **Update spiritual pillars or practices**: Edit `data/pillars/data.ts`.
5. **Update initial prayer intentions or church prayers**: Edit `data/prayer/data.ts`.

After editing, run `npx tsc --noEmit` or `npm run build` to verify type safety.
