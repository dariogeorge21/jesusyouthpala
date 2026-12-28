-- ============================================================================
-- Jesus Youth Pala CMS — Sample Seed Data & Super Admin Bootstrap
-- File: supabase/seed.sql
-- ============================================================================
--
-- HOW TO APPLY THIS SEED FILE:
--   1. Ensure `supabase/migrations/0001_initial_cms_schema.sql` has been
--      applied first.
--   2. Open Supabase Dashboard -> SQL Editor -> New query, paste this script,
--      and click "Run" (or run via psql after the migration).
--   3. Modify any names, dates, contacts, or descriptions below as needed.
--   4. At the bottom of this file, replace the placeholder UUID/email/name to
--      promote your first Supabase Auth user to Council Super Admin!
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TEAMS (Council + Core Official Ministry Teams)
-- ----------------------------------------------------------------------------
INSERT INTO public.teams (slug, workspace_path, name, display_order, team_type, official_ministry, description, coordinator_name, coordinator_phone, tint_class, is_active)
VALUES
  (
    'zonal-council',
    '/council',
    'Zonal Council',
    1,
    'council',
    NULL,
    'Discerning the vision and pastoral direction of Jesus Youth Pala while supporting every ministry and local fellowship.',
    'Arun Jose',
    '+91 98000 11102',
    'glass-tint-1',
    true
  ),
  (
    'campus-team',
    '/campus',
    'Campus Team',
    2,
    'ministry',
    'campus',
    'Accompanying college and university students across Pala through weekly prayer fellowships, retreats, and mentoring.',
    'Neha Mathew',
    '+91 98000 11103',
    'glass-tint-2',
    true
  ),
  (
    'parish-team',
    '/parish',
    'Parish Team',
    3,
    'ministry',
    'parish',
    'Rooting the movement in local parishes by nurturing prayer groups, supporting parish youth and building lasting communities of faith.',
    'Jibin Sebastian',
    '+91 98000 11107',
    'glass-tint-4',
    true
  ),
  (
    'teens-team',
    '/teens',
    'Teens Team',
    4,
    'ministry',
    'teens',
    'Walking alongside school-going teens with joyful camps, creative sessions, and grounded faith formation.',
    'Toby Sebastian',
    '+91 98000 11104',
    'glass-tint-4',
    true
  ),
  (
    'music-team',
    '/music',
    'Music Team',
    5,
    'ministry',
    'music',
    'Leading the community in praise, worship, and liturgical music at gatherings, retreats, and zonal nights.',
    'Kevin Varghese',
    '+91 98000 11105',
    'glass-tint-5',
    true
  ),
  (
    'intercession-team',
    '/intercession',
    'Intercession Team',
    6,
    'ministry',
    'intercession',
    'Holding the zone, its events, and every submitted prayer intention in faithful adoration and intercession.',
    'Riya Thomas',
    '+91 98000 11101',
    'glass-tint-1',
    true
  ),
  (
    'mission-team',
    '/mission',
    'Mission Team',
    7,
    'ministry',
    'mission',
    'Organising outreach visits, mercy works, and missionary initiatives across villages and neighbouring regions.',
    'Alen George',
    '+91 98000 11106',
    'glass-tint-5',
    true
  )
ON CONFLICT (slug) DO UPDATE
SET workspace_path = EXCLUDED.workspace_path,
    official_ministry = EXCLUDED.official_ministry,
    coordinator_phone = EXCLUDED.coordinator_phone;

-- ----------------------------------------------------------------------------
-- 2. GATHERING CALENDAR (Recurring Weekly & Dedicated Events)
-- ----------------------------------------------------------------------------
INSERT INTO public.gatherings (
  title, recurrence_type, day_of_week, specific_date, from_time, to_time,
  location_name, directions_query, team_id, conducted_by, contact_person_name, contact_phone,
  special_note, cancelled_note, is_featured, is_published
)
SELECT
  v.title,
  v.recurrence_type::public.gathering_type_enum,
  v.day_of_week,
  v.specific_date,
  v.from_time::TIME,
  v.to_time::TIME,
  v.location_name,
  v.directions_query,
  t.id,
  v.conducted_by,
  v.contact_person_name,
  v.contact_phone,
  v.special_note,
  v.cancelled_note,
  v.is_featured,
  true
FROM (
  VALUES
    ('Intercession Prayer', 'recurring', 0, NULL::DATE, '18:30', '20:00', 'Chapel, Pala', 'Chapel+Pala+Kerala', 'intercession-team', 'Intercession Team', 'Riya Thomas', '+91 98000 11101', NULL, NULL, false),
    ('Feast of the Immaculate Conception: Holy Mass & Youth Gathering', 'dedicated', NULL::SMALLINT, DATE '2026-12-08', '17:00', '19:30', 'Parish Church, Pala', 'St+Thomas+Cathedral+Pala+Kerala', 'zonal-council', 'Zonal Council', 'Arun Jose', '+91 98000 11102', 'All teams together this evening.', NULL, false),
    ('Campus Fellowship', 'recurring', 2, NULL::DATE, '16:30', '18:00', 'College Campus, Pala', 'St+Thomas+College+Pala+Kerala', 'campus-team', 'Campus Team', 'Neha Mathew', '+91 98000 11103', NULL, NULL, false),
    ('Teens Gathering', 'recurring', 2, NULL::DATE, '18:30', '19:30', 'Parish Hall, Pala', 'Parish+Hall+Pala+Kerala', 'teens-team', 'Teens Team', 'Toby Sebastian', '+91 98000 11104', NULL, NULL, false),
    ('Christmas Carol Practice', 'dedicated', NULL::SMALLINT, DATE '2026-12-11', '17:00', '18:30', 'Parish Hall, Pala', 'Parish+Hall+Pala+Kerala', 'music-team', 'Music Team', 'Kevin Varghese', '+91 98000 11105', 'Open to everyone who’d like to sing this Christmas.', NULL, false),
    ('Praise & Worship Night', 'recurring', 4, NULL::DATE, '19:00', '21:00', 'Parish Hall, Pala', 'Parish+Hall+Pala+Kerala', 'music-team', 'Music Team', 'Kevin Varghese', '+91 98000 11105', NULL, NULL, true),
    ('Mission Outreach Prep', 'recurring', 5, NULL::DATE, '15:00', '17:00', 'Youth Centre, Pala', 'Jesus+Youth+Centre+Pala+Kerala', 'mission-team', 'Mission Team', 'Alen George', '+91 98000 11106', NULL, NULL, false),
    ('Zonal Council Meeting', 'recurring', 5, NULL::DATE, '17:30', '19:00', 'Youth Centre, Pala', 'Jesus+Youth+Centre+Pala+Kerala', 'zonal-council', 'Zonal Council', 'Arun Jose', '+91 98000 11102', NULL, 'Not happening this week · Resumes next Saturday', false)
) AS v(title, recurrence_type, day_of_week, specific_date, from_time, to_time, location_name, directions_query, team_slug, conducted_by, contact_person_name, contact_phone, special_note, cancelled_note, is_featured)
LEFT JOIN public.teams t ON t.slug = v.team_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.gatherings g WHERE g.title = v.title
);

-- ----------------------------------------------------------------------------
-- 3. INITIAL PRAYER REQUESTS
-- ----------------------------------------------------------------------------
INSERT INTO public.prayer_requests (author_name, request_text, visibility, is_approved, prayed_count)
SELECT v.author_name, v.request_text, v.visibility::public.prayer_visibility_enum, true, v.prayed_count
FROM (
  VALUES
    ('Anna M.', 'For my mother’s recovery after surgery, and strength for our family.', 'public', 25),
    ('Anonymous', 'For guidance as I begin a new job next month.', 'public', 18),
    ('Joel K.', 'For the youth of our parish preparing for the convention.', 'public', 24)
) AS v(author_name, request_text, visibility, prayed_count)
WHERE NOT EXISTS (
  SELECT 1 FROM public.prayer_requests pr WHERE pr.request_text = v.request_text
);

-- ----------------------------------------------------------------------------
-- 4. PRAYERS (Markdown + Normal Format)
-- ----------------------------------------------------------------------------
INSERT INTO public.prayers (slug, display_order, prayer_name, content_format, prayer_content, excerpt, is_published)
VALUES
  (
    'our-father',
    1,
    'Our Father',
    'markdown',
    E'Our Father, who art in heaven,\nhallowed be thy name;\nthy kingdom come,\nthy will be done on earth as it is in heaven.\n\nGive us this day our daily bread,\nand forgive us our trespasses,\nas we forgive those who trespass against us;\nand lead us not into temptation,\nbut deliver us from evil. Amen.',
    '“Our Father, who art in heaven, hallowed be thy name…”',
    true
  ),
  (
    'hail-mary',
    2,
    'Hail Mary',
    'markdown',
    E'Hail Mary, full of grace,\nthe Lord is with thee.\nBlessed art thou among women,\nand blessed is the fruit of thy womb, Jesus.\n\nHoly Mary, Mother of God,\npray for us sinners,\nnow and at the hour of our death. Amen.',
    '“Hail Mary, full of grace, the Lord is with thee…”',
    true
  ),
  (
    'glory-be',
    3,
    'Glory Be',
    'plain_text',
    'Glory be to the Father, and to the Son, and to the Holy Spirit, as it was in the beginning, is now, and ever shall be, world without end. Amen.',
    '“Glory be to the Father, and to the Son, and to the Holy Spirit…”',
    true
  ),
  (
    'memorare',
    4,
    'Memorare',
    'markdown',
    E'Remember, O most gracious Virgin Mary,\nthat never was it known that anyone who fled to thy protection,\nimplored thy help, or sought thy intercession was left unaided.\n\nInspired by this confidence, I fly unto thee,\nO Virgin of virgins, my Mother.\nTo thee do I come, before thee I stand, sinful and sorrowful.\nO Mother of the Word Incarnate, despise not my petitions,\nbut in thy mercy hear and answer me. Amen.',
    '“Remember, O most gracious Virgin Mary…”',
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. ACTIVITIES & ANNOUNCEMENTS (Section 05)
-- ----------------------------------------------------------------------------
INSERT INTO public.activities (slug, title, activity_date, fallback_image_url, image_alt, summary, description, is_published)
VALUES
  (
    'christmas-carol-night',
    'Christmas Carol Night',
    DATE '2026-12-22',
    '/images/carol-night.jpg',
    'Young people holding candles and singing carols in a warmly lit parish hall',
    'Over 200 young people from across Pala gathered for an evening of carols, prayer and fellowship, ending with a candlelight procession through the parish…',
    'Over 200 young people from across Pala gathered for an evening of carols, prayer and fellowship, ending with a candlelight procession through the parish courtyard and shared warm refreshments.',
    true
  ),
  (
    'campus-christmas-celebration',
    'Campus Christmas Celebration',
    DATE '2026-12-18',
    '/images/campus-christmas-celebration.jpg',
    'Students sharing cake and laughter in a college hall',
    'Students from seven colleges across Pala came together to share homemade cake, carols and testimonies of faith before heading home for the Christmas break.',
    'Students from seven colleges across Pala came together to share homemade cake, carols and testimonies of faith before heading home for the Christmas break.',
    true
  ),
  (
    'advent-recollection',
    'Advent Recollection',
    DATE '2026-11-30',
    '/images/retreat-circle.jpg',
    'A quiet prayer circle in a chapel with soft window light',
    'A quiet evening of Scripture reflection, silent adoration and reconciliation to prepare our hearts for Advent.',
    'A quiet evening of Scripture reflection, silent adoration and reconciliation to prepare our hearts for Advent.',
    true
  ),
  (
    'village-mission-outreach',
    'Village Mission Outreach',
    DATE '2026-11-15',
    '/images/village-outreach.jpg',
    'Young volunteers with families in a rural Kerala setting',
    'Volunteers spent the weekend visiting families in rural Pala, sharing warm meals, listening to stories and praying together.',
    'Volunteers spent the weekend visiting families in rural Pala, sharing warm meals, listening to stories and praying together.',
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.announcements (title, announced_date, description, is_new, is_published)
SELECT v.title, v.announced_date, v.description, v.is_new, true
FROM (
  VALUES
    ('Christmas Midnight Mass: youth choir rehearsal', DATE '2026-12-21', 'Final rehearsal on 24 December at 6:00 PM in the Parish Hall. All choir members, please be on time.', true),
    ('Pala Youth Convention: registrations open', DATE '2026-12-18', 'Register by 10 January for the convention on 23–25 January. Forms are available from your team coordinator.', true),
    ('No gatherings on Christmas Day', DATE '2026-12-16', 'All weekly gatherings pause on 25 December and resume on 26 December. Merry Christmas!', false),
    ('Welcoming our new Outreach & Evangelisation Team coordinator', DATE '2026-12-02', 'We’re delighted to welcome a new coordinator to lead outreach & evangelisation initiatives for the year ahead.', false)
) AS v(title, announced_date, description, is_new)
WHERE NOT EXISTS (
  SELECT 1 FROM public.announcements a WHERE a.title = v.title
);

-- ----------------------------------------------------------------------------
-- 5B. SAMPLE CAMPUS TEAM GROUPS & MEMBERS (Parent & Sub-Team Members)
-- ----------------------------------------------------------------------------
INSERT INTO public.team_groups (
  team_id, display_order, name, area, members_count
)
SELECT t.id, v.display_order, v.name, v.area, v.members_count
FROM public.teams t
CROSS JOIN (
  VALUES
    (1, 'St Thomas College', 'Pala', 22),
    (2, 'St. Joseph’s College of Engineering & Technology, Choondacherry', 'Pala', 14),
    (3, 'Alphonsa College, Pala', 'Pala', 25)
) AS v(display_order, name, area, members_count)
WHERE t.slug = 'campus-team'
ON CONFLICT (team_id, name) DO NOTHING;

INSERT INTO public.team_members (
  team_id, group_id, member_tier, role_label, full_name, initials, phone_display, display_order
)
SELECT t.id, NULL, 'leader'::public.team_member_tier_enum, 'TEAM COORDINATOR', 'Sebin Jo Saji', 'SJ', '+91 94003 89831', 1
FROM public.teams t
WHERE t.slug = 'campus-team'
  AND NOT EXISTS (
    SELECT 1 FROM public.team_members tm WHERE tm.team_id = t.id AND tm.full_name = 'Sebin Jo Saji'
  );

INSERT INTO public.team_members (
  team_id, group_id, member_tier, role_label, full_name, initials, phone_display, display_order
)
SELECT t.id, g.id, 'coordinator'::public.team_member_tier_enum, 'COORDINATOR', 'Angelin Rony', 'AR', '+91 98000 33303', 1
FROM public.teams t
JOIN public.team_groups g ON g.team_id = t.id AND g.name = 'St Thomas College'
WHERE t.slug = 'campus-team'
  AND NOT EXISTS (
    SELECT 1 FROM public.team_members tm WHERE tm.team_id = t.id AND tm.group_id = g.id AND tm.full_name = 'Angelin Rony'
  );

-- ============================================================================
-- 6. BOOTSTRAP YOUR FIRST SUPER ADMIN (COUNCIL TEAM)
-- ============================================================================
-- After creating a user in Supabase Auth (Authentication -> Users -> Add user),
-- uncomment and update the query below with their UUID, email, and full name:

INSERT INTO public.admin_profiles (user_id, email, full_name, role, is_active)
VALUES (
  'd5ffaab7-1aa8-4511-b919-6c96bb4ab328',
  'mail.dariogeorge@gmail.com',
  'Council Manager',
  'super_admin',
  true
)
ON CONFLICT (user_id) DO UPDATE
SET role = 'super_admin', is_active = true;
-- ============================================================================
