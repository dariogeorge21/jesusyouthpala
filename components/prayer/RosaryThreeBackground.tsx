"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface RosaryThreeBackgroundProps {
  /** Incremented whenever a Hail Mary is completed to trigger a soft liquid wave surge. */
  pulseKey?: number;
  /** Current Hail Mary count used to drive the liquid fill across the 50 loop beads. */
  todayCount?: number;
}

interface Point {
  x: number;
  y: number;
}

interface BeadNode {
  x: number;
  y: number;
  angleDeg: number;
  isOurFather: boolean;
  /** 1..50 for loop Hail Mary beads, or 0 for Our Father / pendant beads. */
  hailMaryIndex: number;
  /** Decade index (0..4) for loop Our Father spacer beads. */
  ourFatherDecadeIndex: number;
  /** Normalized position (0..1) along the full cord path. */
  progressRatio: number;
}

function cubicPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  };
}

/** Sample a closed multi-segment cubic Bezier curve uniformly by arc length. */
function sampleLoopByArcLength(
  segments: [Point, Point, Point, Point][],
  targetCount: number
): { points: Point[]; pathD: string; totalLength: number } {
  const dense: Point[] = [];
  const cumLen: number[] = [0];
  const stepsPerSeg = 48;

  for (let s = 0; s < segments.length; s++) {
    const [p0, p1, p2, p3] = segments[s];
    for (let i = s === 0 ? 0 : 1; i <= stepsPerSeg; i++) {
      const pt = cubicPoint(p0, p1, p2, p3, i / stepsPerSeg);
      const prev = dense[dense.length - 1];
      if (prev) {
        cumLen.push(cumLen[cumLen.length - 1] + Math.hypot(pt.x - prev.x, pt.y - prev.y));
      }
      dense.push(pt);
    }
  }

  const totalLength = cumLen[cumLen.length - 1] || 1;
  const points: Point[] = [];

  for (let i = 0; i < targetCount; i++) {
    const targetDist = (i / targetCount) * totalLength;
    let lo = 0;
    let hi = cumLen.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] < targetDist) lo = mid + 1;
      else hi = mid;
    }
    const idx = Math.max(1, lo);
    const d0 = cumLen[idx - 1];
    const d1 = cumLen[idx];
    const f = d1 - d0 > 0 ? (targetDist - d0) / (d1 - d0) : 0;
    const a = dense[idx - 1];
    const b = dense[idx];
    points.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  }

  const first = segments[0][0];
  let pathD = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (const [, p1, p2, p3] of segments) {
    pathD += ` C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
  }
  pathD += " Z";

  return { points, pathD, totalLength };
}

function buildHangingRosaryGeometry(w: number, h: number) {
  // ~16px inset from card edges plus bead radius margin so beads sit nicely
  // inside the rounded corners without clipping or crowding the corner labels.
  const inset = 22;
  const junction: Point = { x: 78, y: h - 108 };

  // Smooth hanging loop matching the sketch:
  //   bottom-left junction → up left side (~16px from edge) → arches gently
  //   across the top (clearing corner header text) → down right side →
  //   across bottom below slider → back to bottom-left junction.
  const segments: [Point, Point, Point, Point][] = [
    // 1. Junction up the left side toward upper-left corner
    [
      junction,
      { x: inset + 2, y: h - 150 },
      { x: inset - 2, y: h * 0.48 },
      { x: inset + 10, y: 120 },
    ],
    // 2. Upper-left corner sweeping gently up across top arch
    [
      { x: inset + 10, y: 120 },
      { x: inset + 20, y: 54 },
      { x: w * 0.25, y: 18 },
      { x: w * 0.5, y: 20 },
    ],
    // 3. Top center sweeping gently across to upper-right corner
    [
      { x: w * 0.5, y: 20 },
      { x: w * 0.75, y: 18 },
      { x: w - inset - 20, y: 54 },
      { x: w - inset - 10, y: 120 },
    ],
    // 4. Right side sweeping down to lower-right corner
    [
      { x: w - inset - 10, y: 120 },
      { x: w - inset + 2, y: h * 0.48 },
      { x: w - inset + 2, y: h - 154 },
      { x: w - 76, y: h - 86 },
    ],
    // 5. Bottom span gently draping between slider utility links and global counter
    [
      { x: w - 76, y: h - 86 },
      { x: w * 0.68, y: h - 46 },
      { x: w * 0.34, y: h - 50 },
      junction,
    ],
  ];

  // 55 loop slots = 5 decades × (10 Hail Mary + 1 Our Father spacer)
  const loopSlots = 55;
  const { points, pathD, totalLength } = sampleLoopByArcLength(
    segments,
    loopSlots
  );

  const loopBeads: BeadNode[] = [];
  let hmCounter = 0;

  for (let i = 0; i < loopSlots; i++) {
    const pt = points[i];
    const nextPt = points[(i + 1) % loopSlots];
    const angleDeg =
      (Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x) * 180) / Math.PI;
    const isOurFather = i % 11 === 0;
    const ourFatherDecadeIndex = isOurFather ? Math.floor(i / 11) : -1;
    if (!isOurFather) hmCounter += 1;

    loopBeads.push({
      x: pt.x,
      y: pt.y,
      angleDeg,
      isOurFather,
      hailMaryIndex: isOurFather ? 0 : hmCounter, // 1..50
      ourFatherDecadeIndex, // 0..4 for large beads
      progressRatio: i / loopSlots,
    });
  }

  // Hanging pendant strand from junction down toward the bottom-left corner cross
  const pendantEnd: Point = { x: 38, y: h - 68 };
  const pendantCtrl: Point = { x: 60, y: h - 86 };
  const pendantD = `M ${junction.x.toFixed(1)} ${junction.y.toFixed(1)} Q ${pendantCtrl.x.toFixed(1)} ${pendantCtrl.y.toFixed(1)}, ${pendantEnd.x.toFixed(1)} ${pendantEnd.y.toFixed(1)}`;

  const quadPoint = (t: number): Point => {
    const mt = 1 - t;
    return {
      x: mt * mt * junction.x + 2 * mt * t * pendantCtrl.x + t * t * pendantEnd.x,
      y: mt * mt * junction.y + 2 * mt * t * pendantCtrl.y + t * t * pendantEnd.y,
    };
  };

  // 5 pendant beads next to the cross (1 Our Father + 3 Hail Mary + 1 Our Father),
  // ALWAYS filled by default and excluded from the 50 Hail Mary counter.
  const pendantBeads: BeadNode[] = [0.16, 0.35, 0.54, 0.73, 0.92].map((t, idx) => {
    const pt = quadPoint(t);
    const isOurFather = idx === 0 || idx === 4;
    return {
      x: pt.x,
      y: pt.y,
      angleDeg: 135,
      isOurFather,
      hailMaryIndex: 0,
      ourFatherDecadeIndex: -1,
      progressRatio: t,
    };
  });

  return {
    loopPathD: pathD,
    totalLoopLength: totalLength,
    pendantPathD: pendantD,
    junction,
    pendantEnd,
    loopBeads,
    pendantBeads,
  };
}

export function RosaryThreeBackground({
  pulseKey = 0,
  todayCount = 0,
}: RosaryThreeBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 560, height: 620 });
  const [surge, setSurge] = useState(false);
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();

  // Smooth spring-damped 3D tilt driven by pointer inside the card
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const springCfg = { stiffness: 120, damping: 20, mass: 0.9 };
  const smoothX = useSpring(rawMouseX, springCfg);
  const smoothY = useSpring(rawMouseY, springCfg);

  const tiltRotateY = useTransform(smoothX, [-0.5, 0.5], [-5.5, 5.5]);
  const tiltRotateX = useTransform(smoothY, [-0.5, 0.5], [4.5, -4.5]);
  const shiftX = useTransform(smoothX, [-0.5, 0.5], [-5, 5]);
  const shiftY = useTransform(smoothY, [-0.5, 0.5], [-4, 4]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 40 && h > 40) {
        setSize((prev) =>
          Math.abs(prev.width - w) > 2 || Math.abs(prev.height - h) > 2
            ? { width: w, height: h }
            : prev
        );
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || isTouchDevice) return;
    const host = containerRef.current?.parentElement;
    if (!host) return;

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rawMouseX.set(Math.max(-0.5, Math.min(0.5, nx)));
      rawMouseY.set(Math.max(-0.5, Math.min(0.5, ny)));
    };

    const onLeave = () => {
      rawMouseX.set(0);
      rawMouseY.set(0);
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [prefersReducedMotion, isTouchDevice, rawMouseX, rawMouseY]);

  useEffect(() => {
    if (pulseKey <= 0 || prefersReducedMotion) return;
    const start = window.requestAnimationFrame(() => setSurge(true));
    const timer = window.setTimeout(() => setSurge(false), 950);
    return () => {
      window.cancelAnimationFrame(start);
      window.clearTimeout(timer);
    };
  }, [pulseKey, prefersReducedMotion]);

  const geom = useMemo(
    () => buildHangingRosaryGeometry(size.width, size.height),
    [size.width, size.height]
  );

  // Rosary math: 5 decades = 50 Hail Mary beads.
  // After the 50th Hail Mary, the next prayer starts a brand-new rosary at bead 1.
  const filledHailMarys = todayCount <= 0 ? 0 : ((todayCount - 1) % 50) + 1;
  const loopFillFraction = (() => {
    if (filledHailMarys <= 0) return 0;
    if (filledHailMarys >= 50) return 1;
    const decadeIdx = Math.floor((filledHailMarys - 1) / 10);
    const inDecade = ((filledHailMarys - 1) % 10) + 1;
    const slotIdx = decadeIdx * 11 + inDecade;
    return slotIdx / 55;
  })();
  const isFullRosaryGlow = filledHailMarys === 50;

  const loopDashOffset = geom.totalLoopLength * (1 - loopFillFraction);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden rounded-deck"
      style={{ perspective: "1100px" }}
    >
      {/* 3D tilting & gently breathing hanging rosary stage */}
      <motion.div
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX: tiltRotateX,
                rotateY: tiltRotateY,
                x: shiftX,
                y: shiftY,
                transformStyle: "preserve-3d",
              }
        }
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: surge ? [1, 1.018, 1] : 1,
                rotateZ: [0, 0.35, 0, -0.35, 0],
              }
        }
        transition={{
          scale: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
          rotateZ: { duration: 10, repeat: Infinity, ease: "easeInOut" },
        }}
        className="w-full h-full opacity-[0.6]"
      >
        <svg
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          fill="none"
          className="w-full h-full block"
        >
          <defs>
            {/* Soft warm drop shadow under cord & beads */}
            <filter
              id="rosarySoftShadow"
              x="-25%"
              y="-25%"
              width="150%"
              height="160%"
            >
              <feDropShadow
                dx="0"
                dy="4"
                stdDeviation="4.5"
                floodColor="#5A3A24"
                floodOpacity="0.22"
              />
            </filter>

            {/* Softer shadow specifically for the hanging cross */}
            <filter
              id="crossSoftShadow"
              x="-40%"
              y="-40%"
              width="180%"
              height="190%"
            >
              <feDropShadow
                dx="2"
                dy="6"
                stdDeviation="5"
                floodColor="#4A2F1C"
                floodOpacity="0.28"
              />
            </filter>

            {/* Unfilled faded pearl-ivory wooden bead */}
            <radialGradient id="beadUnfilledGrad" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="52%" stopColor="#EDE2D5" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#CBB7A2" stopOpacity="0.58" />
            </radialGradient>

            {/* Filled warm honey-mocha 3D bead */}
            <radialGradient id="beadFilledGrad" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#F5D7AC" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#CFA06E" stopOpacity="0.92" />
              <stop offset="76%" stopColor="#8F623E" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#5D3C25" stopOpacity="0.92" />
            </radialGradient>

            {/* Slightly richer walnut Our Father spacer bead */}
            <radialGradient id="beadOurFatherFilled" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#E6C191" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#A97446" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#513420" stopOpacity="0.96" />
            </radialGradient>

            {/* Shimmering liquid amber gradient flowing through the rosary cord */}
            <linearGradient
              id="liquidCordGrad"
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#6F4E37" stopOpacity="0.88" />
              <stop offset="45%" stopColor="#C99660" stopOpacity="0.92">
                {!prefersReducedMotion && (
                  <animate
                    attributeName="offset"
                    values="0.25;0.65;0.25"
                    dur="6.5s"
                    repeatCount="indefinite"
                  />
                )}
              </stop>
              <stop offset="100%" stopColor="#8B5E3C" stopOpacity="0.85" />
            </linearGradient>

            {/* Warm wood grain gradient for the hanging cross */}
            <linearGradient id="crossWoodGrad" x1="20%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#EAC697" />
              <stop offset="48%" stopColor="#C9935B" />
              <stop offset="100%" stopColor="#8A5A35" />
            </linearGradient>

            {/* Liquid wave meniscus shimmer inside filled beads */}
            <linearGradient id="liquidBeadWave" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#6F4E37" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#C4905B" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#F1D4A7" stopOpacity="0.78" />
            </linearGradient>
          </defs>

          {/* BASE FADED CORD (unfilled) */}
          <g filter="url(#rosarySoftShadow)">
            <path
              d={geom.loopPathD}
              stroke="#BFA891"
              strokeOpacity="0.42"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d={geom.pendantPathD}
              stroke="#BFA891"
              strokeOpacity="0.42"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>

          {/* ANIMATED LIQUID-FILLED CORD (grows smoothly with todayCount) */}
          <g>
            <path
              d={geom.loopPathD}
              stroke="url(#liquidCordGrad)"
              strokeWidth={surge ? "4.6" : "3.6"}
              strokeLinecap="round"
              strokeDasharray={geom.totalLoopLength}
              strokeDashoffset={loopDashOffset}
              style={{
                transition: prefersReducedMotion
                  ? "none"
                  : "stroke-dashoffset 780ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 320ms ease-out",
              }}
            />
            {/* Pendant cord is always filled by default (the 5 introductory beads next to the cross) */}
            <path
              d={geom.pendantPathD}
              stroke="url(#liquidCordGrad)"
              strokeWidth={surge ? "4.2" : "3.4"}
              strokeLinecap="round"
            />
          </g>

          {/* LOOP BEADS (50 Hail Mary + 5 Our Father spacers) */}
          <g filter="url(#rosarySoftShadow)">
            {geom.loopBeads.map((bead, idx) => {
              const r = bead.isOurFather ? 10.5 : 8.2;
              // Large Our Father rules:
              //   - Opening bead (decade 0) is always filled by default.
              //   - Between-decade beads (decade 1..4) fill on the 9th Hail Mary
              //     of the preceding decade (9, 19, 29, 39), alongside that small bead.
              const isFilled = bead.isOurFather
                ? bead.ourFatherDecadeIndex === 0 ||
                  filledHailMarys >= bead.ourFatherDecadeIndex * 10 - 1
                : bead.hailMaryIndex <= filledHailMarys;
              const isLeading =
                !bead.isOurFather && bead.hailMaryIndex === filledHailMarys;

              return (
                <g
                  key={`loop-bead-${idx}`}
                  transform={`translate(${bead.x.toFixed(1)}, ${bead.y.toFixed(1)}) rotate(${bead.angleDeg.toFixed(1)})`}
                >
                  <ellipse
                    rx={r * 1.06}
                    ry={r * 0.92}
                    fill={
                      isFilled
                        ? bead.isOurFather
                          ? "url(#beadOurFatherFilled)"
                          : "url(#beadFilledGrad)"
                        : "url(#beadUnfilledGrad)"
                    }
                    stroke={
                      isFilled
                        ? "rgba(93, 60, 37, 0.45)"
                        : "rgba(111, 78, 55, 0.25)"
                    }
                    strokeWidth="0.9"
                    style={{
                      transition: prefersReducedMotion
                        ? "none"
                        : "fill 450ms ease-out, stroke 450ms ease-out",
                    }}
                  />

                  {isFilled && (
                    <path
                      d={`M ${(-r * 0.72).toFixed(1)} ${(r * 0.1).toFixed(1)} Q 0 ${(-r * 0.25).toFixed(1)} ${(r * 0.72).toFixed(1)} ${(r * 0.1).toFixed(1)} A ${r * 0.95} ${r * 0.85} 0 0 1 ${(-r * 0.72).toFixed(1)} ${(r * 0.1).toFixed(1)} Z`}
                      fill="url(#liquidBeadWave)"
                      opacity="0.35"
                    />
                  )}

                  <ellipse
                    cx={-r * 0.3}
                    cy={-r * 0.3}
                    rx={r * 0.32}
                    ry={r * 0.19}
                    fill="#FFFFFF"
                    opacity={isFilled ? "0.52" : "0.62"}
                  />

                  {isLeading && (
                    <circle
                      r={r + 4.5}
                      stroke="#C99660"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      fill="none"
                    >
                      {!prefersReducedMotion && (
                        <>
                          <animate
                            attributeName="r"
                            values={`${r + 2};${r + 8};${r + 2}`}
                            dur="2.8s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="stroke-opacity"
                            values="0.65;0.1;0.65"
                            dur="2.8s"
                            repeatCount="indefinite"
                          />
                        </>
                      )}
                    </circle>
                  )}
                </g>
              );
            })}
          </g>

          {/* CENTERPIECE MEDAL at bottom-left junction (always filled by default) */}
          <g
            transform={`translate(${geom.junction.x.toFixed(1)}, ${geom.junction.y.toFixed(1)})`}
            filter="url(#rosarySoftShadow)"
          >
            <ellipse
              rx="10.5"
              ry="12.5"
              fill="url(#beadOurFatherFilled)"
              stroke="#6F4E37"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
            <ellipse
              rx="6.2"
              ry="7.8"
              fill="none"
              stroke="#F5D7AC"
              strokeOpacity="0.65"
              strokeWidth="0.9"
            />
          </g>

          {/* PENDANT BEADS (5 beads next to cross — always filled by default, not counted in 50) */}
          <g filter="url(#rosarySoftShadow)">
            {geom.pendantBeads.map((bead, idx) => {
              const r = bead.isOurFather ? 9.4 : 7.6;

              return (
                <g
                  key={`pendant-bead-${idx}`}
                  transform={`translate(${bead.x.toFixed(1)}, ${bead.y.toFixed(1)})`}
                >
                  <circle
                    r={r}
                    fill={
                      bead.isOurFather
                        ? "url(#beadOurFatherFilled)"
                        : "url(#beadFilledGrad)"
                    }
                    stroke="rgba(93, 60, 37, 0.45)"
                    strokeWidth="0.9"
                  />
                  <ellipse
                    cx={-r * 0.28}
                    cy={-r * 0.3}
                    rx={r * 0.3}
                    ry={r * 0.18}
                    fill="#FFFFFF"
                    opacity="0.52"
                  />
                </g>
              );
            })}
          </g>

          {/* HANGING 3D WOODEN CROSS in bottom-left corner with natural pendulum sway */}
          <g
            transform={`translate(${geom.pendantEnd.x.toFixed(1)}, ${geom.pendantEnd.y.toFixed(1)})`}
            filter="url(#crossSoftShadow)"
          >
            <g transform="rotate(14)">
              {!prefersReducedMotion && (
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="10;18;10"
                  dur="6.8s"
                  repeatCount="indefinite"
                  calcMode="spline"
                  keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
                />
              )}
              <circle
                cx="0"
                cy="3"
                r="4"
                fill="none"
                stroke="#6F4E37"
                strokeWidth="1.8"
                opacity="0.72"
              />
              <path
                d="M-5.5 8 H5.5 V19 H17.5 V29 H5.5 V50 H-5.5 V29 H-17.5 V19 H-5.5 Z"
                transform="translate(1.5, 2)"
                fill="#5A3A24"
                opacity="0.34"
              />
              <path
                d="M-5.5 8 H5.5 V19 H17.5 V29 H5.5 V50 H-5.5 V29 H-17.5 V19 H-5.5 Z"
                fill="url(#crossWoodGrad)"
                stroke="#7A4F30"
                strokeOpacity={isFullRosaryGlow ? "0.85" : "0.48"}
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M-4 10 H4 V21 H15.5 V23 H-15.5 V21 H-4 Z"
                fill="#FFF5E6"
                opacity="0.42"
              />
            </g>
          </g>
        </svg>
      </motion.div>

      {/* Soft light faded veil so the center counter, prayer quote & slider stay crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 50% 44%, rgba(252, 249, 245, 0.72) 0%, rgba(247, 243, 238, 0.28) 58%, rgba(247, 243, 238, 0) 100%)",
        }}
      />
    </div>
  );
}
