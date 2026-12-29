import { useEffect } from "react";
import type { RefObject } from "react";

/** Gently reveal the sides of the active interior photo on narrow screens. */
export function useMobileInteriorPan(
  active: boolean,
  slideIndex: number,
  scrollRefs: RefObject<(HTMLDivElement | null)[]>,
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
    let stopped = false;
    let legStart = 0;
    let from = 0;
    let toRight = true;

    const stop = () => {
      stopped = true;
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };

    const pan = (time: number) => {
      if (stopped) return;
      const edge = element.scrollWidth - element.clientWidth;
      if (edge <= 0) return;

      if (!legStart) {
        legStart = time;
        from = element.scrollLeft;
      }

      const target = toRight ? edge : 0;
      const duration = toRight && from > 0 ? 4000 : 6500;
      const progress = Math.min((time - legStart) / duration, 1);
      const eased = (1 - Math.cos(progress * Math.PI)) / 2;
      element.scrollLeft = from + (target - from) * eased;

      if (progress === 1) {
        toRight = !toRight;
        legStart = 0;
      }
      frame = window.requestAnimationFrame(pan);
    };

    // The opening film finishes just before the photo crossfade completes.
    timeout = window.setTimeout(() => {
      if (!stopped && element.scrollWidth > element.clientWidth) {
        frame = window.requestAnimationFrame(pan);
      }
    }, 1200);

    element.addEventListener("pointerdown", stop);
    element.addEventListener("touchstart", stop, { passive: true });
    element.addEventListener("wheel", stop, { passive: true });

    return () => {
      stop();
      element.removeEventListener("pointerdown", stop);
      element.removeEventListener("touchstart", stop);
      element.removeEventListener("wheel", stop);
    };
  }, [active, slideIndex, scrollRefs]);
}
