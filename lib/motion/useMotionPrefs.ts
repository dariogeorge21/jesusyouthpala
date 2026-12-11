"use client";

import { useEffect, useState } from "react";

export interface MotionPreferences {
  prefersReducedMotion: boolean;
  isTouchDevice: boolean;
}

export function useMotionPrefs(): MotionPreferences {
  const [prefs, setPrefs] = useState<MotionPreferences>({
    prefersReducedMotion: false,
    isTouchDevice: false,
  });

  useEffect(() => {
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");

    const update = () => {
      setPrefs({
        prefersReducedMotion: reducedQuery.matches,
        isTouchDevice:
          coarseQuery.matches ||
          "ontouchstart" in window ||
          navigator.maxTouchPoints > 0,
      });
    };

    update();
    reducedQuery.addEventListener("change", update);
    coarseQuery.addEventListener("change", update);

    return () => {
      reducedQuery.removeEventListener("change", update);
      coarseQuery.removeEventListener("change", update);
    };
  }, []);

  return prefs;
}
