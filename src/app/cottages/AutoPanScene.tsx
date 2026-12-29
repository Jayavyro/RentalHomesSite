"use client";

import { useRef, type ReactNode } from "react";
import { useMobileInteriorPan, type PanBounds } from "./useMobileInteriorPan";

/** A plan drawing that pans by itself on narrow screens. */
export default function AutoPanScene({ className, label, bounds, children }: {
  className: string;
  label: string;
  bounds: PanBounds;
  children: ReactNode;
}) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  useMobileInteriorPan(true, 0, refs, bounds);

  return (
    <section ref={(element) => { refs.current[0] = element; }} className={className} aria-label={label}>
      {children}
    </section>
  );
}
