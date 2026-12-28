export const MOTION_DURATIONS = {
  fast: 0.3,
  base: 0.6,
  slow: 1.0,
  heroLockup: 0.9,
  heroSculpture: 1.4,
  zebra: 0.36,
  countUp: 1.2,
  imageReveal: 0.9,
  imageDesaturate: 0.6,
  beadFill: 0.4,
  candleLoop: 6.0,
  errorShake: 0.3,
  ghostDrift: 12.0,
  reduced: 0.18,
  lenis: 1.1,
} as const;

export const MOTION_EASINGS = {
  reveal: [0.22, 1, 0.36, 1] as const,
  scrub: [0.42, 0, 0.58, 1] as const,
  gsapReveal: "power3.out",
  gsapScrub: "power1.inOut",
} as const;

export const MOTION_SPRINGS = {
  igCorner: { type: "spring" as const, stiffness: 300, damping: 30 },
  navDot: { type: "spring" as const, stiffness: 380, damping: 32 },
  knob: { type: "spring" as const, stiffness: 340, damping: 28 },
  tap: { type: "spring" as const, stiffness: 520, damping: 28 },
  banner: { type: "spring" as const, stiffness: 320, damping: 28 },
} as const;

export const MOTION_STAGGER = {
  default: 0.08,
  intentions: 0.04,
  letter: 0.03,
} as const;

export const MOTION_DISTANCES = {
  revealOffset: 24,
  parallaxMax: 40,
  heroRise: 12,
  pillarLift: 8,
  eventOffsetDelay: 80,
  rowShift: 4,
  errorShake: 2,
} as const;

export const MOTION_VIEWPORT = {
  threshold: 0.2,
  once: true,
} as const;
