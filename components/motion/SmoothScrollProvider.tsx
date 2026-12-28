"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  type RefObject,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import { CrudParticleOverlay } from "@/components/ui/CrudParticles";
import { MOTION_DURATIONS } from "@/lib/motion/tokens";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollContextValue {
  scrollTo: (target: number | string | HTMLElement) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

function isNestedScrollableTarget(target: EventTarget | null): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    if (
      node.tagName === "TEXTAREA" ||
      node.tagName === "SELECT" ||
      node.hasAttribute("data-lenis-prevent") ||
      node.hasAttribute("data-lenis-prevent-wheel")
    ) {
      return true;
    }
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function SmoothScrollRouteSync({
  lenisRef,
  stageRef,
}: {
  lenisRef: RefObject<Lenis | null>;
  stageRef: RefObject<HTMLDivElement | null>;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (document.body.style.overflow === "hidden") {
      document.body.style.overflow = "";
    }
    if (stageRef.current) {
      stageRef.current.style.transform = "";
    }

    const lenis = lenisRef.current;
    if (!lenis) return;

    lenis.reset();
    lenis.resize();
    const rafId = window.requestAnimationFrame(() => {
      lenis.resize();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, lenisRef, stageRef]);

  return null;
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();

  useEffect(() => {
    const stageEl = stageRef.current;
    if (prefersReducedMotion || isTouchDevice) {
      lenisRef.current = null;
      if (stageEl) {
        stageEl.style.transform = "";
      }
      return;
    }

    const lenis = new Lenis({
      duration: MOTION_DURATIONS.lenis,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Recompute Lenis limits whenever document body height changes (Suspense streaming, tabs, forms).
    let resizeRaf = 0;
    const scheduleResize = () => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        lenis.resize();
      });
    };

    const resizeObserver = new ResizeObserver(scheduleResize);
    resizeObserver.observe(document.body);
    resizeObserver.observe(document.documentElement);
    scheduleResize();

    // Subtle logarithmic elastic overscroll resistance at top/bottom scroll boundaries.
    let virtualPull = 0;
    let springRaf = 0;
    let settleTimeout: number | null = null;

    const applyStageTransform = (pull: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const clampedOffset =
        Math.sign(pull) * 20 * (1 - Math.exp(-Math.abs(pull) / 140));
      if (Math.abs(clampedOffset) < 0.25) {
        stage.style.transform = "";
      } else {
        stage.style.transform = `translate3d(0, ${clampedOffset.toFixed(2)}px, 0)`;
      }
    };

    const startSpringReturn = () => {
      if (springRaf) return;
      const step = () => {
        virtualPull *= 0.8;
        applyStageTransform(virtualPull);
        if (Math.abs(virtualPull) < 0.4) {
          virtualPull = 0;
          if (stageRef.current) stageRef.current.style.transform = "";
          springRaf = 0;
          return;
        }
        springRaf = window.requestAnimationFrame(step);
      };
      springRaf = window.requestAnimationFrame(step);
    };

    const onBoundaryWheel = (e: WheelEvent) => {
      if (isNestedScrollableTarget(e.target)) return;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const y = window.scrollY;
      const atTop = y <= 1 && e.deltaY < 0;
      const atBottom = y >= maxScroll - 1 && e.deltaY > 0;

      if (atTop || atBottom) {
        if (springRaf) {
          window.cancelAnimationFrame(springRaf);
          springRaf = 0;
        }
        virtualPull = Math.max(-280, Math.min(280, virtualPull - e.deltaY * 0.45));
        applyStageTransform(virtualPull);
        if (settleTimeout !== null) window.clearTimeout(settleTimeout);
        settleTimeout = window.setTimeout(startSpringReturn, 95);
      } else if (virtualPull !== 0) {
        startSpringReturn();
      }
    };

    window.addEventListener("wheel", onBoundaryWheel, { passive: true });

    return () => {
      window.removeEventListener("wheel", onBoundaryWheel);
      if (settleTimeout !== null) window.clearTimeout(settleTimeout);
      if (springRaf) window.cancelAnimationFrame(springRaf);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      if (stageEl) stageEl.style.transform = "";
      resizeObserver.disconnect();
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReducedMotion, isTouchDevice]);

  const scrollTo = useCallback(
    (target: number | string | HTMLElement) => {
      if (lenisRef.current && !prefersReducedMotion) {
        lenisRef.current.scrollTo(target);
        return;
      }

      if (typeof target === "number") {
        window.scrollTo({
          top: target,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      } else if (typeof target === "string") {
        const el = document.querySelector(target);
        el?.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      } else {
        target.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      }
    },
    [prefersReducedMotion]
  );

  return (
    <SmoothScrollContext.Provider value={{ scrollTo }}>
      <Suspense fallback={null}>
        <SmoothScrollRouteSync lenisRef={lenisRef} stageRef={stageRef} />
      </Suspense>
      <CrudParticleOverlay />
      <div ref={stageRef}>{children}</div>
    </SmoothScrollContext.Provider>
  );
}
