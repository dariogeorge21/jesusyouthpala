import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessPrayerModules,
  canAccessTeamModule,
  canReadPrivatePrayerRequests,
  isSuperAdmin,
} from "../lib/auth/permissions";
import type { AdminSession } from "../lib/auth/types";
import {
  canAccessWorkspace,
  getPrimaryWorkspacePath,
  getWorkspaceBasePath,
  getWorkspaceContextFromPathname,
  getWorkspacePermissions,
  translateLegacyAdminPath,
} from "../lib/auth/workspaces";
import {
  OFFICIAL_MINISTRIES,
  OFFICIAL_MINISTRY_KEYS,
} from "../lib/cms/ministries";
import {
  applyDeleteOrder,
  applyInsertOrder,
  applyMoveOrder,
  applyScopedOrderMutation,
  clampOrderPosition,
} from "../lib/cms/ordering";
import {
  GalleryUpsertSchema,
  GatheringUpsertSchema,
  PrayerUpsertSchema,
  PresignMediaSchema,
  TeamGroupUpsertSchema,
  TeamMemberUpsertSchema,
  TeamUpsertSchema,
} from "../lib/cms/validation";
import { evaluateR2Quota, getR2LimitsConfig } from "../lib/r2/config";

test("R2 Quota Guard enforces 8 GB storage cap and 750k Class A ops cap", () => {
  const limits = getR2LimitsConfig();
  assert.equal(limits.maxStorageBytes, 8_000_000_000);
  assert.equal(limits.warnStorageBytes, 6_500_000_000);
  assert.equal(limits.maxClassAOps, 750_000);

  const ok = evaluateR2Quota({
    usedBytes: 2_000_000_000,
    totalObjects: 400,
    classAOps: 1200,
    incomingBytes: 1_000_000,
    limits,
  });
  assert.equal(ok.canUpload, true);
  assert.equal(ok.isWarning, false);
  assert.equal(ok.isStorageFull, false);

  const warn = evaluateR2Quota({
    usedBytes: 6_600_000_000,
    totalObjects: 1800,
    classAOps: 2000,
    incomingBytes: 500_000,
    limits,
  });
  assert.equal(warn.canUpload, true);
  assert.equal(warn.isWarning, true);

  const blocked = evaluateR2Quota({
    usedBytes: 7_999_000_000,
    totalObjects: 2400,
    classAOps: 2000,
    incomingBytes: 2_000_000,
    limits,
  });
  assert.equal(blocked.canUpload, false);
  assert.equal(blocked.isStorageFull, true);

  const opsBlocked = evaluateR2Quota({
    usedBytes: 1_000_000,
    totalObjects: 10,
    classAOps: 750_000,
    incomingBytes: 100_000,
    limits,
  });
  assert.equal(opsBlocked.canUpload, false);
  assert.equal(opsBlocked.isOpsFull, true);
});

test("Granular RBAC enforces all 5 permission rules across Council, Campus, and Intercession", () => {
  const councilSession: AdminSession = {
    userId: "u1",
    email: "council@jy.org",
    fullName: "Council Lead",
    role: "super_admin",
    isActive: true,
    memberships: [],
  };

  const campusAdminSession: AdminSession = {
    userId: "u2",
    email: "campus@jy.org",
    fullName: "Campus Lead",
    role: "team_admin",
    isActive: true,
    memberships: [
      {
        id: "m1",
        team_id: "team-campus",
        team_slug: "campus-team",
        team_name: "Campus Team",
        team_type: "ministry",
        // 1. Read-only announcements & Read+Create activities
        can_read_announcements: true,
        can_create_announcements: false,
        can_read_activities: true,
        can_create_activities: true,
        // 2. No private prayer read
        can_read_private_prayer_requests: false,
        can_manage_prayer_corner: false,
        can_manage_prayers: false,
        // 3. Campus Team members + groups
        can_manage_team_members: true,
        can_manage_team_groups: true,
        // 4. Gallery images only (no videos)
        can_manage_gallery_images: true,
        can_manage_gallery_videos: false,
        // 5. Own team calendar only
        can_manage_calendar: true,
      },
    ],
  };

  const intercessionAdminSession: AdminSession = {
    userId: "u3",
    email: "intercession@jy.org",
    fullName: "Intercession Lead",
    role: "team_admin",
    isActive: true,
    memberships: [
      {
        id: "m2",
        team_id: "team-intercession",
        team_slug: "intercession-team",
        team_name: "Intercession Team",
        team_type: "ministry",
        can_read_announcements: true,
        can_create_announcements: false,
        can_read_activities: true,
        can_create_activities: false,
        can_read_private_prayer_requests: true,
        can_manage_prayer_corner: true,
        can_manage_prayers: true,
        can_manage_team_members: false,
        can_manage_team_groups: false,
        can_manage_gallery_images: false,
        can_manage_gallery_videos: false,
        can_manage_calendar: true,
      },
    ],
  };

  // Council manages everything
  assert.equal(isSuperAdmin(councilSession), true);
  assert.equal(canAccessPrayerModules(councilSession, "prayers"), true);
  assert.equal(canReadPrivatePrayerRequests(councilSession), true);
  assert.equal(canAccessTeamModule(councilSession, "team-campus", "calendar"), true);

  // 1. Read-only announcements vs Create+Read activities
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "announcements_read"), true);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "announcements_create"), false);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "activities_create"), true);

  // 2. Private prayer requests & Prayer management
  assert.equal(canReadPrivatePrayerRequests(campusAdminSession), false);
  assert.equal(canReadPrivatePrayerRequests(intercessionAdminSession), true);
  assert.equal(canAccessPrayerModules(campusAdminSession, "prayers"), false);
  assert.equal(canAccessPrayerModules(intercessionAdminSession, "prayers"), true);

  // 3. Campus Team members & groups
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "team_members"), true);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "team_groups"), true);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-intercession", "team_members"), false);

  // 4. Gallery images vs videos
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "gallery_images"), true);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "gallery_videos"), false);

  // 5. Gathering calendar scoped strictly to own team
  assert.equal(canAccessTeamModule(campusAdminSession, "team-campus", "calendar"), true);
  assert.equal(canAccessTeamModule(campusAdminSession, "team-intercession", "calendar"), false);
});

test("Zod schemas validate Teams, Groups, Members, Gatherings, Prayers, and Gallery rules", () => {
  assert.equal(OFFICIAL_MINISTRIES.length, 23);
  assert.equal(OFFICIAL_MINISTRY_KEYS.length, 23);

  assert.equal(
    TeamUpsertSchema.safeParse({
      name: "Campus Team",
      display_order: 2,
      team_type: "ministry",
      official_ministry: "invalid_ministry",
      description: "Accompanying college students across Pala.",
      coordinator_name: "Neha Mathew",
      coordinator_phone: "+91 98000 11103",
    }).success,
    false
  );
  assert.equal(
    TeamUpsertSchema.safeParse({
      name: "Formation Team",
      display_order: 23,
      team_type: "ministry",
      official_ministry: "formation",
      description: "Accompanying discipleship and formation tracks across Pala.",
      coordinator_name: "Sneha Kurian",
      coordinator_phone: "+91 98000 11106",
    }).success,
    true
  );
  assert.equal(
    TeamUpsertSchema.safeParse({
      name: "Nurses & Healthcare Team",
      display_order: 7,
      team_type: "ministry",
      official_ministry: "nurses_healthcare",
      description: "Connecting healthcare professionals and students in prayer.",
      coordinator_name: "Anu Joseph",
      coordinator_phone: "+91 98000 11108",
    }).success,
    true
  );
  assert.equal(
    TeamUpsertSchema.safeParse({
      name: "Nurses & Healthcare Team",
      display_order: 7,
      team_type: "ministry",
      official_ministry: "nurses_healthcare",
      description: "Connecting healthcare professionals and students in prayer.",
      coordinator_name: "Anu Joseph",
      coordinator_phone: "abc",
    }).success,
    false
  );
  assert.equal(
    TeamUpsertSchema.safeParse({
      name: "Custom Wing",
      display_order: 9,
      team_type: "other",
      custom_type_label: "Creative Wing",
      description: "Handles photography and reels for Jesus Youth Pala.",
      coordinator_name: "Joel Thomas",
      coordinator_phone: "+91 98000 11109",
    }).success,
    false
  );

  assert.equal(
    PresignMediaSchema.safeParse({
      fileName: "bad<name>.png",
      mimeType: "image/png",
      sizeBytes: 120_000,
      module: "teams",
    }).success,
    false
  );
  assert.equal(
    PresignMediaSchema.safeParse({
      fileName: "coordinator-photo.webp",
      mimeType: "image/webp",
      sizeBytes: 9_000_000,
      module: "teams",
    }).success,
    false
  );
  assert.equal(
    PresignMediaSchema.safeParse({
      fileName: "coordinator-photo.webp",
      mimeType: "image/webp",
      sizeBytes: 240_000,
      module: "teams",
    }).success,
    true
  );

  assert.equal(
    TeamGroupUpsertSchema.safeParse({
      team_id: "11111111-1111-4111-8111-111111111111",
      name: "St Thomas College",
      display_order: 1,
      area: "Pala",
    }).success,
    true
  );

  assert.equal(
    TeamMemberUpsertSchema.safeParse({
      team_id: "11111111-1111-4111-8111-111111111111",
      group_id: "22222222-2222-4222-8222-222222222222",
      member_tier: "coordinator",
      role_label: "COORDINATOR",
      full_name: "Angelin Rony",
      phone_display: "+91 98000 33303",
    }).success,
    true
  );

  assert.equal(
    GatheringUpsertSchema.safeParse({
      title: "Praise Night",
      recurrence_type: "recurring",
      day_of_week: 4,
      from_time: "19:00",
      to_time: "18:00",
      location_name: "Parish Hall",
      conducted_by: "Music Team",
      contact_person_name: "Kevin",
      contact_phone: "+91 98000 11105",
    }).success,
    false
  );

  assert.equal(
    PrayerUpsertSchema.safeParse({
      prayer_name: "Angelus",
      display_order: 5,
      content_format: "plain_text",
      prayer_content: "The Angel of the Lord declared unto Mary.",
    }).success,
    true
  );

  assert.equal(
    GalleryUpsertSchema.safeParse({
      media_type: "video",
      title: "Convention Reel",
      instagram_video_url: "https://www.instagram.com/reel/abc123/",
    }).success,
    true
  );
});

test("Divided workspaces map routes, isolate team access, and redirect legacy paths", () => {
  const councilSession: AdminSession = {
    userId: "u1",
    email: "council@jy.org",
    fullName: "Council Lead",
    role: "super_admin",
    isActive: true,
    memberships: [],
  };

  const campusSession: AdminSession = {
    userId: "u2",
    email: "campus@jy.org",
    fullName: "Campus Lead",
    role: "team_admin",
    isActive: true,
    memberships: [
      {
        id: "m1",
        team_id: "team-campus",
        team_slug: "campus-team",
        team_name: "Campus Team",
        team_type: "ministry",
        can_read_announcements: true,
        can_create_announcements: false,
        can_read_activities: true,
        can_create_activities: true,
        can_read_private_prayer_requests: false,
        can_manage_prayer_corner: false,
        can_manage_prayers: false,
        can_manage_team_members: true,
        can_manage_team_groups: true,
        can_manage_gallery_images: true,
        can_manage_gallery_videos: false,
        can_manage_calendar: true,
      },
    ],
  };

  assert.equal(getWorkspaceBasePath("zonal-council"), "/council");
  assert.equal(getWorkspaceBasePath("campus-team"), "/campus");
  assert.equal(getWorkspaceBasePath("custom-media"), "/portal/custom-media");

  assert.equal(getPrimaryWorkspacePath(councilSession), "/council");
  assert.equal(getPrimaryWorkspacePath(campusSession), "/campus");

  assert.equal(canAccessWorkspace(campusSession, "campus-team"), true);
  assert.equal(canAccessWorkspace(campusSession, "zonal-council"), false);
  assert.equal(canAccessWorkspace(councilSession, "campus-team"), true);

  assert.equal(
    translateLegacyAdminPath("/admin/team-members", campusSession),
    "/campus/team-members"
  );
  assert.equal(
    translateLegacyAdminPath("/admin/users", campusSession),
    "/campus"
  );
  assert.equal(
    translateLegacyAdminPath("/admin/users", councilSession),
    "/council/users"
  );

  const parsedCampus = getWorkspaceContextFromPathname("/campus/team-members");
  assert.equal(parsedCampus?.basePath, "/campus");
  assert.equal(parsedCampus?.teamSlug, "campus-team");

  const campusPerms = getWorkspacePermissions({
    session: campusSession,
    teamId: "team-campus",
    teamSlug: "campus-team",
    isCouncil: false,
  });
  assert.equal(campusPerms.canGroups, true);
  assert.equal(campusPerms.canTeams, false);
  assert.equal(campusPerms.canUsers, false);
  assert.equal(campusPerms.canPrayers, false);
});

test("Ordering system shifts positions sequentially on insert, move, delete, and scoped changes", () => {
  const base = [
    { id: "a", display_order: 1 },
    { id: "b", display_order: 2 },
    { id: "c", display_order: 3 },
  ];

  // 1. Insert at first position
  const insertFirst = applyInsertOrder(base, { id: "new1", display_order: 1 }, 1);
  assert.deepEqual(
    insertFirst.map((x) => [x.id, x.display_order]),
    [
      ["new1", 1],
      ["a", 2],
      ["b", 3],
      ["c", 4],
    ]
  );

  // 2. Insert in middle (position 3)
  const insertMid = applyInsertOrder(
    [
      { id: "a", display_order: 1 },
      { id: "b", display_order: 2 },
      { id: "c", display_order: 3 },
      { id: "d", display_order: 4 },
    ],
    { id: "x", display_order: 3 },
    3
  );
  assert.deepEqual(
    insertMid.map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["b", 2],
      ["x", 3],
      ["c", 4],
      ["d", 5],
    ]
  );

  // 3. Insert at end and out-of-range clamping
  const insertEnd = applyInsertOrder(base, { id: "z", display_order: 999 }, 999);
  assert.deepEqual(
    insertEnd.map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["b", 2],
      ["c", 3],
      ["z", 4],
    ]
  );
  assert.equal(clampOrderPosition(0, 5), 1);
  assert.equal(clampOrderPosition(-10, 5), 1);
  assert.equal(clampOrderPosition(99, 5), 5);
  assert.equal(clampOrderPosition(undefined, 5), 5);

  // 4 & 6. Move up: D from 4 -> 2 (A, B, C, D => A, D, B, C)
  const four = [
    { id: "a", display_order: 1 },
    { id: "b", display_order: 2 },
    { id: "c", display_order: 3 },
    { id: "d", display_order: 4 },
  ];
  const moveUp = applyMoveOrder(four, { id: "d", display_order: 2 }, 2);
  assert.deepEqual(
    moveUp.map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["d", 2],
      ["b", 3],
      ["c", 4],
    ]
  );

  // 5 & 6. Move down: B from 2 -> 4 (A, B, C, D => A, C, D, B)
  const moveDown = applyMoveOrder(four, { id: "b", display_order: 4 }, 4);
  assert.deepEqual(
    moveDown.map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["c", 2],
      ["d", 3],
      ["b", 4],
    ]
  );

  // Move last -> first, and first -> last
  assert.deepEqual(
    applyMoveOrder(four, { id: "d", display_order: 1 }, 1).map((x) => x.id),
    ["d", "a", "b", "c"]
  );
  assert.deepEqual(
    applyMoveOrder(four, { id: "a", display_order: 4 }, 4).map((x) => x.id),
    ["b", "c", "d", "a"]
  );

  // 7. Delete first, middle, and last items
  assert.deepEqual(
    applyDeleteOrder(four, "a").map((x) => [x.id, x.display_order]),
    [
      ["b", 1],
      ["c", 2],
      ["d", 3],
    ]
  );
  assert.deepEqual(
    applyDeleteOrder(four, "b").map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["c", 2],
      ["d", 3],
    ]
  );
  assert.deepEqual(
    applyDeleteOrder(four, "d").map((x) => [x.id, x.display_order]),
    [
      ["a", 1],
      ["b", 2],
      ["c", 3],
    ]
  );

  // 8 & 9. Scoped independence: mutating team-1 does not affect team-2
  const multiScope = [
    { id: "t1-a", team_id: "t1", display_order: 1 },
    { id: "t1-b", team_id: "t1", display_order: 2 },
    { id: "t2-a", team_id: "t2", display_order: 1 },
    { id: "t2-b", team_id: "t2", display_order: 2 },
  ];
  const afterT1Insert = applyScopedOrderMutation(
    multiScope,
    (item) => item.team_id === "t1",
    {
      type: "upsert",
      item: { id: "t1-new", team_id: "t1", display_order: 1 },
      requestedOrder: 1,
    }
  );
  assert.deepEqual(
    afterT1Insert
      .filter((x) => x.team_id === "t1")
      .map((x) => [x.id, x.display_order]),
    [
      ["t1-new", 1],
      ["t1-a", 2],
      ["t1-b", 3],
    ]
  );
  assert.deepEqual(
    afterT1Insert
      .filter((x) => x.team_id === "t2")
      .map((x) => [x.id, x.display_order]),
    [
      ["t2-a", 1],
      ["t2-b", 2],
    ]
  );
});
