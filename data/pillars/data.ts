import type { BeginJourneyCard, PillarChapter, PillarItem } from "./types";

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

export const PILLAR_CHAPTERS: PillarChapter[] = [
  {
    id: "prayer",
    num: "01",
    tag: "ENCOUNTER",
    title: "Prayer",
    essence: "Daily, personal time with Jesus, the source of everything we are.",
    tintClass: "pillar-grad-1",
    washClass: "chapter-wash-1",
    imageSide: "left",
    imageSrc: "/images/pillar_01_prayer.jpg",
    imageAlt: "A young person in quiet prayer in a sunlit chapel, seen from behind",
    quote: "Pray without ceasing.",
    citation: "1 THESSALONIANS 5:17",
    meaning:
      "Prayer is the heartbeat of Jesus Youth. Through personal prayer, praise and intercession, we grow in friendship with Jesus and learn to bring every part of life to Him.",
    practices: [
      {
        num: "01",
        title: "Personal prayer every day",
        description: "Quiet conversation with Jesus each morning or evening.",
      },
      {
        num: "02",
        title: "Praise, worship and intercession in prayer groups",
        description: "Lifting our voices and intentions together each week.",
      },
      {
        num: "03",
        title: "Time before the Blessed Sacrament",
        description: "Resting in stillness and adoration before the Eucharist.",
      },
    ],
    startToday: "Set aside fifteen quiet minutes with Jesus.",
    experienceLinks: [
      { label: "Prayer Corner", href: "/#prayer-corner" },
      { label: "Intercession Team", href: "/teams/intercession-team" },
      { label: "Weekly gatherings", href: "/calendar" },
    ],
  },
  {
    id: "word-of-god",
    num: "02",
    tag: "SCRIPTURE",
    title: "Word of God",
    essence: "Letting God speak to us through the Scriptures.",
    tintClass: "pillar-grad-2",
    washClass: "chapter-wash-2",
    imageSide: "right",
    imageSrc: "/images/pillar_02_word.jpg",
    imageAlt: "Hands holding an open Bible in warm window light",
    quote: "Thy word is a lamp to my feet, and a light to my paths.",
    citation: "PSALM 119:105",
    meaning:
      "We read, reflect on and share the Word of God so that it shapes our choices, our friendships and our mission.",
    practices: [
      {
        num: "01",
        title: "Daily Bible reading",
        description: "Opening Scripture every day with a listening heart.",
      },
      {
        num: "02",
        title: "Sharing the Word in small groups",
        description: "Reflecting together on how God’s Word speaks today.",
      },
      {
        num: "03",
        title: "Bible study and formation",
        description: "Growing in understanding through guided study circles.",
      },
    ],
    startToday: "Read one chapter of a Gospel each day this week.",
    experienceLinks: [
      { label: "Formation Team", href: "/teams/formation-team" },
      { label: "Materials", href: "/#explore" },
    ],
  },
  {
    id: "sacraments",
    num: "03",
    tag: "GRACE",
    title: "Sacraments",
    essence: "Meeting Christ in the life of the Church.",
    tintClass: "pillar-grad-3",
    washClass: "chapter-wash-3",
    imageSide: "left",
    imageSrc: "/images/pillar_03_sacraments.jpg",
    imageAlt: "A softly lit church interior with candles and small figures in the pews",
    quote: "I am the living bread which came down from heaven.",
    citation: "JOHN 6:51",
    meaning:
      "In the Holy Eucharist and the Sacrament of Reconciliation we receive the grace that renews us and keeps us close to Jesus and His Church.",
    practices: [
      {
        num: "01",
        title: "Holy Mass, as often as we can",
        description: "Drawing strength from the Eucharist throughout the week.",
      },
      {
        num: "02",
        title: "Regular Confession",
        description: "Returning to God’s mercy and beginning again in peace.",
      },
      {
        num: "03",
        title: "Living in grace and joining parish life",
        description: "Serving faithfully within our local parishes across Pala.",
      },
    ],
    startToday: "Join a weekday Mass this week.",
    experienceLinks: [
      { label: "Parish Team", href: "/teams/parish-team" },
      { label: "Gatherings", href: "/calendar" },
    ],
  },
  {
    id: "fellowship",
    num: "04",
    tag: "COMMUNITY",
    title: "Fellowship",
    essence: "Walking together as friends in faith.",
    tintClass: "pillar-grad-4",
    washClass: "chapter-wash-4",
    imageSide: "right",
    imageSrc: "/images/pillar_04_fellowship.jpg",
    imageAlt: "A circle of young people laughing together outdoors at golden hour",
    quote: "Where there are two or three gathered together in my name, there am I in the midst of them.",
    citation: "MATTHEW 18:20",
    meaning:
      "No one grows alone. In prayer groups and friendships we support, challenge and celebrate one another on the journey.",
    practices: [
      {
        num: "01",
        title: "Belonging to a prayer group",
        description: "Gathering weekly in campuses, parishes and cells.",
      },
      {
        num: "02",
        title: "Friendships rooted in faith",
        description: "Encouraging one another to stay close to Christ.",
      },
      {
        num: "03",
        title: "Sharing life, joys and struggles",
        description: "Walking honestly together through every season.",
      },
    ],
    startToday: "Come to one gathering this week, and bring a friend.",
    experienceLinks: [
      { label: "Weekly gatherings", href: "/calendar" },
      { label: "Campus Team", href: "/teams/campus-team" },
      { label: "Teens Team", href: "/teams/teens-team" },
    ],
  },
  {
    id: "evangelisation",
    num: "05",
    tag: "MISSION",
    title: "Evangelisation",
    essence: "Sharing the joy we have found.",
    tintClass: "pillar-grad-5",
    washClass: "chapter-wash-5",
    imageSide: "left",
    imageSrc: "/images/pillar_05_evangelisation.jpg",
    imageAlt: "A youth worship band on a simple stage with warm lights and a gathered crowd seen from behind",
    quote: "Go ye into the whole world, and preach the gospel to every creature.",
    citation: "MARK 16:15",
    meaning:
      "Every Jesus Youth is a missionary: in our homes, campuses and workplaces, through our witness, our words, our music and our media.",
    practices: [
      {
        num: "01",
        title: "Witness in everyday life",
        description: "Living with quiet joy and integrity wherever we are sent.",
      },
      {
        num: "02",
        title: "Sharing faith with friends",
        description: "Inviting peers to encounter Christ in simple conversations.",
      },
      {
        num: "03",
        title: "Mission through music, media and outreach",
        description: "Using our gifts creatively to proclaim the Good News.",
      },
    ],
    startToday: "Share what God is doing in your life with one friend.",
    experienceLinks: [
      { label: "Mission Team", href: "/teams/mission-team" },
      { label: "Music Team", href: "/teams/music-team" },
      { label: "Campus Team", href: "/teams/campus-team" },
    ],
  },
  {
    id: "option-for-the-poor",
    num: "06",
    tag: "SERVICE",
    title: "Option for the Poor",
    essence: "Seeing Christ in those most in need.",
    tintClass: "pillar-grad-6",
    washClass: "chapter-wash-6",
    imageSide: "right",
    imageSrc: "/images/pillar_06_service.jpg",
    imageAlt: "Young volunteers serving food to families in a rural Kerala setting",
    quote: "As long as you did it to one of these my least brethren, you did it to me.",
    citation: "MATTHEW 25:40",
    meaning:
      "We choose a simple life and reach out to the poor, the sick and the forgotten, serving them with the love of Christ.",
    practices: [
      {
        num: "01",
        title: "Regular service and outreach",
        description: "Visiting families, care homes and rural communities.",
      },
      {
        num: "02",
        title: "Living simply and sharing generously",
        description: "Offering our time, resources and presence freely.",
      },
      {
        num: "03",
        title: "Standing with the marginalised",
        description: "Welcoming every person with dignity and tenderness.",
      },
    ],
    startToday: "Give one hour this month to someone in need.",
    experienceLinks: [
      { label: "Mission Team", href: "/teams/mission-team" },
      { label: "Activities", href: "/#activities" },
    ],
  },
];

export const ORBIT_NODE_POSITIONS = [
  "left-[220px] top-[16px]",
  "left-[396px] top-[118px]",
  "left-[396px] top-[322px]",
  "left-[220px] top-[424px]",
  "left-[43px] top-[322px]",
  "left-[43px] top-[118px]",
] as const;

export const BEGIN_JOURNEY_CARDS: readonly BeginJourneyCard[] = [
  {
    num: "01",
    title: "Come to a gathering",
    description: "Find a prayer gathering near you this week.",
    cta: "VIEW SCHEDULE",
    href: "/calendar",
  },
  {
    num: "02",
    title: "Pray with us",
    description: "Share an intention or pray for others.",
    cta: "PRAYER CORNER",
    href: "/#prayer-corner",
  },
  {
    num: "03",
    title: "Talk to someone",
    description: "Our team would love to hear from you.",
    cta: "GET IN TOUCH",
    href: "/#contact",
  },
];
