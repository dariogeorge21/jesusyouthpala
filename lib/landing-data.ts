export interface NavItem {
  label: string;
  index: string;
  href: string;
}

export interface PillarItem {
  num: string;
  tag: string;
  title: string;
  href: string;
  gradientClass: string;
  description: string;
}

export interface TeamItem {
  num: string;
  name: string;
  category: string;
  description: string;
  coordinatorInitials: string;
  coordinatorName: string;
  href: string;
  tintClass: string;
}

export interface GatheringItem {
  id: string;
  dayOffsetLabel: string;
  timeLabel: string;
  title: string;
  team: string;
  location: string;
  href: string;
}

export interface WeeklyScheduleDay {
  day: string;
  shortDay: string;
  gatherings: {
    time: string;
    title: string;
    team: string;
    location: string;
  }[];
}

export interface EventFeature {
  id: string;
  day?: string;
  month: string;
  weekday?: string;
  title: string;
  team: string;
  meta: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
  actionLabel: string;
}

export interface PrayerIntention {
  id: string;
  author: string;
  timeAgo: string;
  text: string;
  count: number;
  prayed: boolean;
}

export interface ChurchPrayer {
  num: string;
  title: string;
  excerpt: string;
  fullText: string;
  href: string;
}

export const HERO_NAV_ITEMS: NavItem[] = [
  { label: "About", index: "02", href: "#about" },
  { label: "Ministries", index: "03", href: "#ministries" },
  { label: "Gatherings", index: "04", href: "#gatherings" },
  { label: "Activities", index: "05", href: "#activities" },
  { label: "Prayer Corner", index: "06", href: "#prayer-corner" },
  { label: "Contact", index: "07", href: "#contact" },
];

export const SPIRITUAL_PILLARS: PillarItem[] = [
  {
    num: "01",
    tag: "ENCOUNTER",
    title: "Prayer",
    href: "#prayer-corner",
    gradientClass: "pillar-grad-1",
    description: "Daily personal prayer, adoration, and intercession anchoring every gathering.",
  },
  {
    num: "02",
    tag: "SCRIPTURE",
    title: "Word of God",
    href: "#about",
    gradientClass: "pillar-grad-2",
    description: "Reading, meditating on, and sharing Sacred Scripture in everyday youth life.",
  },
  {
    num: "03",
    tag: "GRACE",
    title: "Sacraments",
    href: "#about",
    gradientClass: "pillar-grad-3",
    description: "Drawing strength from the Holy Eucharist and regular Reconciliation.",
  },
  {
    num: "04",
    tag: "COMMUNITY",
    title: "Fellowship",
    href: "#gatherings",
    gradientClass: "pillar-grad-4",
    description: "Walking together in authentic Christian friendship and mutual encouragement.",
  },
  {
    num: "05",
    tag: "MISSION",
    title: "Evangelisation",
    href: "#ministries",
    gradientClass: "pillar-grad-5",
    description: "Witnessing to the joy of Christ across campuses, parishes, and workplaces.",
  },
  {
    num: "06",
    tag: "SERVICE",
    title: "Option for the Poor",
    href: "#activities",
    gradientClass: "pillar-grad-6",
    description: "Reaching out with compassion to those on the margins through concrete service.",
  },
];

export const TEAMS_DATA: TeamItem[] = [
  {
    num: "01",
    name: "Zonal Council",
    category: "GOVERNANCE",
    description:
      "Discerning the vision and pastoral direction of Jesus Youth Pala while supporting every ministry and local fellowship.",
    coordinatorInitials: "ZC",
    coordinatorName: "Coordinator Name",
    href: "/teams/zonal-council",
    tintClass: "glass-tint-1",
  },
  {
    num: "02",
    name: "Campus Team",
    category: "MINISTRY TEAM",
    description:
      "Accompanying college and university students across Pala through weekly prayer fellowships, retreats, and mentoring.",
    coordinatorInitials: "CT",
    coordinatorName: "Coordinator Name",
    href: "/teams/campus-team",
    tintClass: "glass-tint-2",
  },
  {
    num: "03",
    name: "Parish Team",
    category: "MINISTRY TEAM",
    description:
      "Rooting the movement in local parishes by nurturing prayer groups, supporting parish youth and building lasting communities of faith.",
    coordinatorInitials: "AJ",
    coordinatorName: "Coordinator Name",
    href: "/teams/parish-team",
    tintClass: "glass-tint-4",
  },
  {
    num: "04",
    name: "Teens Team",
    category: "MINISTRY TEAM",
    description:
      "Walking alongside school-going teens with joyful camps, creative sessions, and grounded faith formation.",
    coordinatorInitials: "TT",
    coordinatorName: "Coordinator Name",
    href: "/teams/teens-team",
    tintClass: "glass-tint-4",
  },
  {
    num: "05",
    name: "Music Team",
    category: "MINISTRY TEAM",
    description:
      "Leading the community in praise, worship, and liturgical music at gatherings, retreats, and zonal nights.",
    coordinatorInitials: "MT",
    coordinatorName: "Coordinator Name",
    href: "/teams/music-team",
    tintClass: "glass-tint-5",
  },
  {
    num: "06",
    name: "Intercession Team",
    category: "MINISTRY TEAM",
    description:
      "Holding the zone, its events, and every submitted prayer intention in faithful adoration and intercession.",
    coordinatorInitials: "IT",
    coordinatorName: "Coordinator Name",
    href: "/teams/intercession-team",
    tintClass: "glass-tint-1",
  },
  {
    num: "07",
    name: "Formation Team",
    category: "MINISTRY TEAM",
    description:
      "Preparing talks, catechesis, and discipleship tracks to help young people grow in Scripture and Church teaching.",
    coordinatorInitials: "FT",
    coordinatorName: "Coordinator Name",
    href: "/teams/formation-team",
    tintClass: "glass-tint-2",
  },
  {
    num: "08",
    name: "Mission Team",
    category: "MINISTRY TEAM",
    description:
      "Organising outreach visits, mercy works, and missionary initiatives across villages and neighbouring regions.",
    coordinatorInitials: "MS",
    coordinatorName: "Coordinator Name",
    href: "/teams/mission-team",
    tintClass: "glass-tint-5",
  },
];

export const UPCOMING_GATHERINGS: GatheringItem[] = [
  {
    id: "gathering-formation",
    dayOffsetLabel: "01 · TOMORROW",
    timeLabel: "SAT · 3:00 PM",
    title: "Formation Session",
    team: "Formation Team",
    location: "Youth Centre, Pala",
    href: "#gatherings",
  },
  {
    id: "gathering-zonal",
    dayOffsetLabel: "02 · TOMORROW",
    timeLabel: "SAT · 5:30 PM",
    title: "Zonal Council Meeting",
    team: "Zonal Council",
    location: "Youth Centre, Pala",
    href: "#gatherings",
  },
  {
    id: "gathering-parish",
    dayOffsetLabel: "03 · IN 2 DAYS",
    timeLabel: "SUN · 4:00 PM",
    title: "Parish Youth Prayer",
    team: "Parish Team",
    location: "Parish Church, Pala",
    href: "#gatherings",
  },
];

export const WEEKLY_SCHEDULE: WeeklyScheduleDay[] = [
  {
    day: "Monday",
    shortDay: "MON",
    gatherings: [
      {
        time: "6:30 – 7:30 PM",
        title: "Intercession & Rosary",
        team: "Intercession Team",
        location: "Youth Centre Chapel, Pala",
      },
    ],
  },
  {
    day: "Tuesday",
    shortDay: "TUE",
    gatherings: [
      {
        time: "4:30 – 5:45 PM",
        title: "Campus Prayer Cell",
        team: "Campus Team",
        location: "St. Thomas College Grounds",
      },
    ],
  },
  {
    day: "Wednesday",
    shortDay: "WED",
    gatherings: [
      {
        time: "6:00 – 7:30 PM",
        title: "Scripture & Sharing",
        team: "Formation Team",
        location: "Youth Centre, Pala",
      },
    ],
  },
  {
    day: "Thursday",
    shortDay: "THU",
    gatherings: [
      {
        time: "6:30 – 8:00 PM",
        title: "Choir & Worship Practice",
        team: "Music Team",
        location: "Parish Hall, Pala",
      },
    ],
  },
  {
    day: "Friday",
    shortDay: "FRI",
    gatherings: [
      {
        time: "7:00 – 9:00 PM",
        title: "Praise & Worship Night",
        team: "Music Team",
        location: "Parish Hall, Pala",
      },
    ],
  },
  {
    day: "Saturday",
    shortDay: "SAT",
    gatherings: [
      {
        time: "10:00 AM – 12:00 PM",
        title: "Teens Fellowship",
        team: "Teens Team",
        location: "Youth Centre, Pala",
      },
      {
        time: "3:00 – 5:00 PM",
        title: "Formation Session",
        team: "Formation Team",
        location: "Youth Centre, Pala",
      },
      {
        time: "5:30 – 7:00 PM",
        title: "Zonal Council Meeting",
        team: "Zonal Council",
        location: "Youth Centre, Pala",
      },
    ],
  },
  {
    day: "Sunday",
    shortDay: "SUN",
    gatherings: [
      {
        time: "4:00 – 5:30 PM",
        title: "Parish Youth Prayer",
        team: "Parish Team",
        location: "Parish Church, Pala",
      },
    ],
  },
];

export const UPCOMING_EVENTS: EventFeature[] = [
  {
    id: "christmas-carol-night",
    day: "22",
    month: "DEC",
    weekday: "Tuesday",
    title: "Christmas Carol Night",
    team: "Music Team",
    meta: "Music Team · In 11 days",
    imageSrc: "/images/carol-night.jpg",
    imageAlt:
      "Young people at a candlelit Christmas carol night in Kerala holding glowing candles under warm string lights",
    href: "#activities",
    actionLabel: "DETAILS ↗",
  },
  {
    id: "pala-youth-convention",
    day: "14",
    month: "JAN",
    weekday: "Thursday",
    title: "Youth Convention",
    team: "Formation Team",
    meta: "Formation Team · In 34 days",
    imageSrc: "/images/youth-convention.jpg",
    imageAlt:
      "Young people with raised hands in worship inside a bright airy convention hall in Kerala",
    href: "#activities",
    actionLabel: "DETAILS ↗",
  },
];

export const RECENT_EVENTS: EventFeature[] = [
  {
    id: "silent-prayer-retreat",
    month: "18 NOV",
    title: "Silent Prayer Retreat",
    team: "Parish Team",
    meta: "Parish Team · Recently held",
    imageSrc: "/images/retreat-circle.jpg",
    imageAlt:
      "Youth retreat circle sitting together in prayer and reflection in a sunlit Kerala courtyard",
    href: "#activities",
    actionLabel: "GALLERY ↗",
  },
  {
    id: "village-outreach",
    month: "04 NOV",
    title: "Village Outreach Visit",
    team: "Mission Team",
    meta: "Mission Team · Recently held",
    imageSrc: "/images/village-outreach.jpg",
    imageAlt:
      "Catholic youth volunteers on a warm community outreach visit in a Kerala village",
    href: "#activities",
    actionLabel: "GALLERY ↗",
  },
];

export const INITIAL_INTENTIONS: PrayerIntention[] = [
  {
    id: "int-1",
    author: "Anna M.",
    timeAgo: "2h ago",
    text: "For my mother’s recovery after surgery, and strength for our family.",
    count: 25,
    prayed: true,
  },
  {
    id: "int-2",
    author: "Anonymous",
    timeAgo: "5h ago",
    text: "For guidance as I begin a new job next month.",
    count: 18,
    prayed: false,
  },
  {
    id: "int-3",
    author: "Joel K.",
    timeAgo: "1d ago",
    text: "For the youth of our parish preparing for the convention.",
    count: 24,
    prayed: false,
  },
];

export const CHURCH_PRAYERS: ChurchPrayer[] = [
  {
    num: "01",
    title: "Our Father",
    excerpt: "“Our Father, who art in heaven, hallowed be thy name…”",
    fullText:
      "The Lord’s Prayer taught by Jesus to His disciples, inviting us to call God our Father and ask for His Kingdom, daily bread, forgiveness, and deliverance.",
    href: "#prayer-corner",
  },
  {
    num: "02",
    title: "Hail Mary",
    excerpt: "“Hail Mary, full of grace, the Lord is with thee…”",
    fullText:
      "The Angelic Salutation and Elizabeth’s greeting combined with our petition asking Mary, Mother of God, to pray for us now and at the hour of our death.",
    href: "#prayer-corner",
  },
  {
    num: "03",
    title: "Glory Be",
    excerpt: "“Glory be to the Father, and to the Son, and to the Holy Spirit…”",
    fullText:
      "The traditional Doxology giving praise and glory to the Most Holy Trinity, now and forever.",
    href: "#prayer-corner",
  },
  {
    num: "04",
    title: "Memorare",
    excerpt: "“Remember, O most gracious Virgin Mary…”",
    fullText:
      "A classic Marian prayer of trust and confidence, remembering that never was it known that anyone who fled to Mary’s protection was left unaided.",
    href: "#prayer-corner",
  },
];
