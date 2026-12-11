"use client";
import { useEffect } from "react";

/**
 * Scroll reveals and the tagline word by word reveal. Uses IntersectionObserver only (no scroll listeners).
 * Content stays fully visible without JavaScript or with reduced motion.
 */
export function LandingEffects() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".lp .rv"));
    // Anything already on screen shows at once, so the first paint never flashes hidden then visible.
    const below: HTMLElement[] = [];
    for (const n of nodes) {
      if (n.getBoundingClientRect().top < window.innerHeight * 0.9) n.classList.add("in");
      else below.push(n);
    }
    root.classList.add("lp-js");

    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            reveal.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    below.forEach((n) => reveal.observe(n));

    const words = Array.from(document.querySelectorAll<HTMLElement>(".lp-tag .w"));
    const wordObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const el = e.target as HTMLElement;
            el.style.transitionDelay = `${Math.min(words.indexOf(el) * 40, 600)}ms`;
            el.classList.add("on");
            wordObserver.unobserve(el);
          }
        }),
      { rootMargin: "0px 0px -35% 0px" },
    );
    words.forEach((w) => wordObserver.observe(w));

    return () => {
      root.classList.remove("lp-js");
      reveal.disconnect();
      wordObserver.disconnect();
    };
  }, []);
  return null;
}
