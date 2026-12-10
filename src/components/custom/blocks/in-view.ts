"use client";

import { useEffect, useState } from "react";

/**
 * True once the element has scrolled into view, and stays true. Hand `watch`
 * to the element's `ref`.
 */
export function useInView(threshold = 0.25) {
  const [node, setNode] = useState<Element | null>(null);
  const [inView, setInView] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (!node || inView) return;
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [node, threshold, inView]);

  return [setNode, inView] as const;
}
