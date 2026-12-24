"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface RevealProps {
  /**
   * "rise" slides up a little while it fades in: for headings, text and cards.
   * "fade" only fades in: for images and buttons, which feel harsh when they move.
   */
  variant?: "rise" | "fade";
  /** Wait this long after the element comes into view. Use it to show a row one by one. */
  delayMs?: number;
  className?: string;
  children: ReactNode;
}

/**
 * Fades its content in the first time it scrolls into view, and never again: scrolling back up
 * and down leaves it as it is. Without JavaScript, or for people who asked for less motion, the
 * content is simply there.
 */
export function Reveal({ variant = "rise", delayMs = 0, className, children }: RevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      data-reveal={variant}
      data-revealed={isRevealed ? "true" : "false"}
      style={{ "--reveal-delay": `${delayMs}ms` } as CSSProperties}
      className={className}
    >
      {children}
    </div>
  );
}
