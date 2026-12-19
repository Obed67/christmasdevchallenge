"use client";

import { useEffect } from "react";

/**
 * Fait apparaître les blocs .reveal de manière fluide sans jamais laisser
 * un élément masqué lors d'un défilement rapide (desktop ou mobile).
 */
export function RevealOnScroll() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (elements.length === 0) return;

    const revealVisible = () => {
      const limit = (window.innerHeight || 900) * 1.05;
      for (const el of elements) {
        if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top <= limit) {
          el.classList.add("is-visible");
        }
      }
    };

    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.01, rootMargin: "80px 0px 80px 0px" },
    );

    elements.forEach((el) => observer.observe(el));
    document.documentElement.classList.add("reveal-ready");
    revealVisible();

    let raf = 0;
    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          revealVisible();
        });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
      document.documentElement.classList.remove("reveal-ready");
    };
  }, []);

  return null;
}
