import type { ChurchPrayer, PrayerIntention } from "./types";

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
