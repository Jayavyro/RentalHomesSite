import { useEffect } from "react";
import type { RefObject } from "react";

/** How far the pan travels, as fractions of the full image width. */
export type PanBounds = readonly [start: number, end: number];

const FULL_WIDTH: PanBounds = [0, 1];
const FULL_SWEEP_MS = 6500;
const RESUME_AFTER_MS = 3000;

/**
 * Plays a wide image on narrow screens: from the center to the right edge,
 * across to the left edge, and back. Touching or dragging it pauses the pan, which then
 * carries on from where it was left: to the right first, then to the left.
 */
export function useMobileInteriorPan(
  active: boolean,
  slideIndex: number,
  scrollRefs: RefObject<(HTMLElement | null)[]>,
  bounds: PanBounds = FULL_WIDTH,
) {
  useEffect(() => {
    if (!active) return;

    const mobile = window.matchMedia("(max-width: 760px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!mobile.matches || reducedMotion.matches) return;

    const element = scrollRefs.current[slideIndex];
    if (!element) return;

    let frame = 0;
    let timeout = 0;
    let legStart = 0;
    let duration = 0;
    let from = 0;
    let toRight = true;

    const range = () => {
      const edge = Math.max(0, element.scrollWidth - element.clientWidth);
      const left = Math.min(edge, bounds[0] * element.scrollWidth);
      const right = Math.max(left, Math.min(edge, bounds[1] * element.scrollWidth - element.clientWidth));
      return { left, right };
    };

    const pan = (time: number) => {
      const { left, right } = range();
      if (right - left < 1) return;
      const target = toRight ? right : left;

      if (!legStart) {
        legStart = time;
        from = element.scrollLeft;
        // Keep the same speed however much of the width is left to cover.
        duration = Math.max(2000, (FULL_SWEEP_MS * Math.abs(target - from)) / (right - left));
      }

      const progress = Math.min((time - legStart) / duration, 1);
      const eased = (1 - Math.cos(progress * Math.PI)) / 2;
      element.scrollLeft = from + (target - from) * eased;

      if (progress === 1) {
        toRight = !toRight;
        legStart = 0;
      }
      frame = window.requestAnimationFrame(pan);
    };

    const stop = () => {
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };

    const playAfter = (delay: number, prepare?: () => void) => {
      stop();
      timeout = window.setTimeout(() => {
        prepare?.();
        legStart = 0;
        frame = window.requestAnimationFrame(pan);
      }, delay);
    };

    // After a drag, carry on from the new position, heading right first.
    const pause = () => playAfter(RESUME_AFTER_MS, () => { toRight = true; });

    const moveToStart = () => {
      const { left, right } = range();
      element.scrollLeft = (left + right) / 2;
    };

    // Waits out the crossfade from the opening film, then starts panning to the right.
    playAfter(1200, moveToStart);

    const events = ["pointerdown", "touchstart", "touchmove", "wheel"] as const;
    events.forEach((name) => element.addEventListener(name, pause, { passive: true }));

    return () => {
      stop();
      events.forEach((name) => element.removeEventListener(name, pause));
    };
  }, [active, slideIndex, scrollRefs, bounds]);
}
