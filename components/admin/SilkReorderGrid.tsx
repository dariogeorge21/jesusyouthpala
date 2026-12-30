"use client";

import gsap from "gsap";
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface SilkReorderGridProps<T extends { id: string }> {
  items: T[];
  disabled?: boolean;
  onReorder: (itemId: string, targetOrder: number, originEl?: HTMLElement | null) => void;
  className?: string;
  renderItem: (
    item: T,
    index: number,
    meta: {
      isDragging: boolean;
      isHolding: boolean;
      isFirst: boolean;
      isLast: boolean;
      holdProgress: number;
      moveUp: () => void;
      moveDown: () => void;
      dragHandleProps: {
        "data-silk-handle"?: string;
        onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void;
      };
    }
  ) => React.ReactNode;
}

const HOLD_MS_MOUSE = 160;
const HOLD_MS_TOUCH = 220;
const MOVE_CANCEL_PX = 8;

interface ActiveDragState {
  id: string;
  startIndex: number;
  targetIndex: number;
  offsetX: number;
  offsetY: number;
  lastX: number;
  lastY: number;
  lastTime: number;
  width: number;
  height: number;
}

export function SilkReorderGrid<T extends { id: string }>({
  items,
  disabled = false,
  onReorder,
  className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4",
  renderItem,
}: SilkReorderGridProps<T>) {
  const { prefersReducedMotion } = useMotionPrefs();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<{ x: number; y: number; id: string; index: number; pointerId: number } | null>(null);
  const dragRef = useRef<ActiveDragState | null>(null);
  const orderedIdsRef = useRef<string[]>(items.map((i) => i.id));
  const pendingDropRef = useRef(false);

  const [holdingId, setHoldingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [previewOrder, setPreviewOrder] = useState<string[] | null>(null);

  // Keep ordered item list synced when not actively dragging
  const activeItems = React.useMemo(() => {
    if (!previewOrder) return items;
    const map = new Map(items.map((i) => [i.id, i]));
    const next: T[] = [];
    for (const id of previewOrder) {
      const item = map.get(id);
      if (item) next.push(item);
    }
    for (const item of items) {
      if (!previewOrder.includes(item.id)) next.push(item);
    }
    return next;
  }, [items, previewOrder]);

  useEffect(() => {
    orderedIdsRef.current = activeItems.map((i) => i.id);
  }, [activeItems]);

  const snapshotRects = useCallback(() => {
    const rects = new Map<string, DOMRect>();
    for (const [id, el] of itemRefs.current.entries()) {
      rects.set(id, el.getBoundingClientRect());
    }
    prevRectsRef.current = rects;
  }, []);

  const syncItemRefs = useCallback(() => {
    const root = containerRef.current;
    if (!root) return;
    const nextMap = new Map<string, HTMLDivElement>();
    const nodes = root.querySelectorAll<HTMLDivElement>("[data-silk-item-id]");
    nodes.forEach((node) => {
      const id = node.dataset.silkItemId;
      if (id) nextMap.set(id, node);
    });
    itemRefs.current = nextMap;
  }, []);

  // FLIP animate cards smoothly whenever order shifts (silk paper parting)
  useLayoutEffect(() => {
    syncItemRefs();
    if (prefersReducedMotion) {
      prevRectsRef.current.clear();
      return;
    }

    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    const currentDragId = dragRef.current?.id ?? null;
    for (const [id, el] of itemRefs.current.entries()) {
      if (id === currentDragId) continue;
      const prev = prevRects.get(id);
      if (!prev) continue;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;

      gsap.killTweensOf(el);
      gsap.fromTo(
        el,
        { x: dx, y: dy, scale: 0.992 },
        {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.34,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    }
    prevRectsRef.current.clear();
  }, [activeItems, prefersReducedMotion, syncItemRefs]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const removeGhost = useCallback(() => {
    if (ghostRef.current) {
      gsap.killTweensOf(ghostRef.current);
      ghostRef.current.remove();
      ghostRef.current = null;
    }
  }, []);

  const cleanupGlobalListenersRef = useRef<(() => void) | null>(null);

  const finalizeDrop = useCallback(
    (commit: boolean) => {
      clearHoldTimer();
      cleanupGlobalListenersRef.current?.();
      cleanupGlobalListenersRef.current = null;

      const drag = dragRef.current;
      holdStartRef.current = null;
      setHoldingId(null);

      if (!drag) return;
      if (pendingDropRef.current) return;
      pendingDropRef.current = true;

      const ghost = ghostRef.current;
      const originSlot = itemRefs.current.get(drag.id) ?? null;
      const moved = commit && drag.targetIndex !== drag.startIndex;

      const finish = () => {
        removeGhost();
        if (originSlot) {
          gsap.set(originSlot, { clearProps: "opacity,transform" });
        }
        dragRef.current = null;
        pendingDropRef.current = false;
        setDraggingId(null);
        setPreviewOrder(null);
        if (moved) {
          onReorder(drag.id, drag.targetIndex + 1, originSlot);
        }
      };

      if (!ghost || !originSlot || prefersReducedMotion) {
        finish();
        return;
      }

      // Silk paper soft landing onto its new slot
      const targetRect = originSlot.getBoundingClientRect();
      gsap.killTweensOf(ghost);
      gsap.to(ghost, {
        left: targetRect.left,
        top: targetRect.top,
        width: targetRect.width,
        scale: 1,
        rotate: 0,
        rotateX: 0,
        rotateY: 0,
        boxShadow:
          "0 4px 12px -4px rgba(69, 42, 22, 0.14), 0 0 0 1px rgba(111, 78, 55, 0.12)",
        duration: 0.28,
        ease: "power3.out",
        onComplete: finish,
      });
    },
    [clearHoldTimer, onReorder, prefersReducedMotion, removeGhost]
  );

  const activateDrag = useCallback(
    (clientX: number, clientY: number) => {
      const start = holdStartRef.current;
      if (!start) return;
      const el = itemRefs.current.get(start.id);
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const ids = items.map((i) => i.id);
      const startIdx = ids.indexOf(start.id);
      if (startIdx === -1) return;

      // Subtle tactile feedback on touch devices where supported
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(12);
        } catch {
          // ignore
        }
      }

      // Create floating silk paper ghost
      const clone = el.cloneNode(true) as HTMLDivElement;
      clone.setAttribute("aria-hidden", "true");
      clone.style.position = "fixed";
      clone.style.left = `${rect.left}px`;
      clone.style.top = `${rect.top}px`;
      clone.style.width = `${rect.width}px`;
      clone.style.height = `${rect.height}px`;
      clone.style.margin = "0";
      clone.style.zIndex = "999";
      clone.style.pointerEvents = "none";
      clone.style.transformOrigin = "center center";
      clone.style.transformStyle = "preserve-3d";
      clone.style.willChange = "transform, left, top, box-shadow";
      clone.style.borderRadius = "1rem";
      clone.style.background = "rgba(255, 253, 250, 0.97)";
      clone.style.cursor = "grabbing";
      document.body.appendChild(clone);
      ghostRef.current = clone;

      dragRef.current = {
        id: start.id,
        startIndex: startIdx,
        targetIndex: startIdx,
        offsetX: clientX - rect.left,
        offsetY: clientY - rect.top,
        lastX: clientX,
        lastY: clientY,
        lastTime: performance.now(),
        width: rect.width,
        height: rect.height,
      };

      setHoldingId(null);
      setDraggingId(start.id);
      setPreviewOrder(ids);

      // Gentle silk lift with perspective tilt
      if (!prefersReducedMotion) {
        gsap.fromTo(
          clone,
          {
            scale: 0.995,
            rotate: 0,
            boxShadow: "0 2px 6px rgba(69,42,22,0.08)",
          },
          {
            scale: 1.036,
            rotate: -0.8,
            boxShadow:
              "0 28px 54px -18px rgba(69, 42, 22, 0.28), 0 12px 24px -10px rgba(69, 42, 22, 0.16), 0 0 0 1px rgba(111, 78, 55, 0.26)",
            duration: 0.22,
            ease: "power2.out",
          }
        );
      }
    },
    [items, prefersReducedMotion]
  );

  const handleGlobalPointerMove = useCallback(
    (e: PointerEvent) => {
      const start = holdStartRef.current;
      const drag = dragRef.current;

      // Still waiting for hold threshold — cancel if user scrolls
      if (start && !drag) {
        const dx = Math.abs(e.clientX - start.x);
        const dy = Math.abs(e.clientY - start.y);
        if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) {
          clearHoldTimer();
          holdStartRef.current = null;
          setHoldingId(null);
          cleanupGlobalListenersRef.current?.();
          cleanupGlobalListenersRef.current = null;
        }
        return;
      }

      if (!drag || !ghostRef.current) return;
      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime);
      const vx = (e.clientX - drag.lastX) / dt; // px/ms
      const vy = (e.clientY - drag.lastY) / dt;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastTime = now;

      const targetLeft = e.clientX - drag.offsetX;
      const targetTop = e.clientY - drag.offsetY;

      // Silk paper air-resistance tilt responding to drag velocity
      const tiltZ = Math.max(-5.5, Math.min(5.5, vx * 4.5));
      const tiltY = Math.max(-8, Math.min(8, vx * 6.5));
      const tiltX = Math.max(-7, Math.min(7, -vy * 5.5));

      if (prefersReducedMotion) {
        ghostRef.current.style.left = `${targetLeft}px`;
        ghostRef.current.style.top = `${targetTop}px`;
      } else {
        gsap.to(ghostRef.current, {
          left: targetLeft,
          top: targetTop,
          rotate: tiltZ,
          rotateX: tiltX,
          rotateY: tiltY,
          transformPerspective: 900,
          duration: 0.14,
          ease: "power2.out",
          overwrite: "auto",
        });
      }

      // Check which slot the dragged card's center hovers over
      const centerX = targetLeft + drag.width / 2;
      const centerY = targetTop + drag.height / 2;
      const currentIds = orderedIdsRef.current;

      let hoverIdx = -1;
      let closestDist = Infinity;
      for (let idx = 0; idx < currentIds.length; idx++) {
        const id = currentIds[idx];
        const el = itemRefs.current.get(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const inside =
          centerX >= r.left - 8 &&
          centerX <= r.right + 8 &&
          centerY >= r.top - 8 &&
          centerY <= r.bottom + 8;
        if (inside) {
          hoverIdx = idx;
          break;
        }
        const d = Math.hypot(centerX - (r.left + r.width / 2), centerY - (r.top + r.height / 2));
        if (d < closestDist) {
          closestDist = d;
          hoverIdx = idx;
        }
      }

      if (hoverIdx !== -1 && hoverIdx !== drag.targetIndex) {
        snapshotRects();
        const nextIds = [...currentIds];
        const fromIdx = nextIds.indexOf(drag.id);
        if (fromIdx !== -1) {
          const [moved] = nextIds.splice(fromIdx, 1);
          nextIds.splice(hoverIdx, 0, moved);
          drag.targetIndex = hoverIdx;
          orderedIdsRef.current = nextIds;
          setPreviewOrder(nextIds);
        }
      }
    },
    [clearHoldTimer, prefersReducedMotion, snapshotRects]
  );

  const startHold = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      item: T,
      index: number,
      fromGrip = false
    ) => {
      if (disabled || pendingDropRef.current || dragRef.current) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;

      // Ignore clicks on interactive controls inside the card (unless initiated from grip handle)
      if (!fromGrip) {
        const targetEl = e.target as HTMLElement | null;
        if (
          targetEl?.closest("button, a, input, select, textarea, [data-no-drag]")
        ) {
          return;
        }
      }

      clearHoldTimer();
      holdStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        id: item.id,
        index,
        pointerId: e.pointerId,
      };
      setHoldingId(item.id);

      const onMove = (ev: PointerEvent) => handleGlobalPointerMove(ev);
      const onUp = () => finalizeDrop(true);
      const onCancel = () => finalizeDrop(false);
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") finalizeDrop(false);
      };

      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);

      cleanupGlobalListenersRef.current = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
      };

      const holdMs =
        e.pointerType === "touch"
          ? HOLD_MS_TOUCH
          : fromGrip
            ? 90
            : HOLD_MS_MOUSE;
      const startX = e.clientX;
      const startY = e.clientY;
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        activateDrag(startX, startY);
      }, holdMs);
    },
    [activateDrag, clearHoldTimer, disabled, finalizeDrop, handleGlobalPointerMove]
  );

  const handleMoveToOrder = useCallback(
    (itemId: string, nextOrder: number) => {
      if (disabled) return;
      onReorder(itemId, nextOrder);
    },
    [disabled, onReorder]
  );

  // Snapshot rects whenever items settle so keyboard Move Up/Down also FLIP-animates smoothly
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => snapshotRects());
    return () => window.cancelAnimationFrame(raf);
  }, [activeItems, snapshotRects]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      clearHoldTimer();
      removeGhost();
      cleanupGlobalListenersRef.current?.();
      cleanupGlobalListenersRef.current = null;
    };
  }, [clearHoldTimer, removeGhost]);

  const onContainerPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      const itemNode = target?.closest<HTMLElement>("[data-silk-item-id]");
      if (!itemNode) return;
      const itemId = itemNode.dataset.silkItemId;
      if (!itemId) return;
      const index = activeItems.findIndex((i) => i.id === itemId);
      if (index === -1) return;
      const fromGrip = Boolean(target?.closest("[data-silk-handle]"));
      startHold(e, activeItems[index], index, fromGrip);
    },
    [activeItems, startHold]
  );

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerDown={onContainerPointerDown}
    >
      {activeItems.map((item, index) => {
        const isDragging = draggingId === item.id;
        const isHolding = holdingId === item.id;
        const isFirst = index === 0;
        const isLast = index === activeItems.length - 1;

        return (
          <div
            key={item.id}
            data-silk-item-id={item.id}
            style={{
              touchAction: isDragging ? "none" : "pan-y",
              userSelect: isDragging || isHolding ? "none" : undefined,
            }}
            className={`relative rounded-2xl transition-all duration-200 ${
              isDragging
                ? "opacity-25 scale-[0.985] ring-2 ring-dashed ring-primary/40 bg-warm-sand/30"
                : isHolding
                  ? "scale-[0.992] cursor-grabbing"
                  : disabled
                    ? ""
                    : "cursor-grab"
            }`}
          >
            {renderItem(item, index, {
              isDragging,
              isHolding,
              isFirst,
              isLast,
              holdProgress: isHolding ? 1 : 0,
              moveUp: () => {
                if (!isFirst) handleMoveToOrder(item.id, index);
              },
              moveDown: () => {
                if (!isLast) handleMoveToOrder(item.id, index + 2);
              },
              dragHandleProps: {
                "data-silk-handle": "true",
              },
            })}
          </div>
        );
      })}
    </div>
  );
}
