"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function RankRevealList({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLOListElement>(null);

  React.useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      list.classList.add("is-revealed");
      return;
    }

    list.classList.add("rank-reveal-ready");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        list.classList.add("is-revealed");
        observer.disconnect();
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <ol ref={ref} className={cn("rank-reveal", className)}>
      {children}
    </ol>
  );
}

export function rankRowStyle(index: number): React.CSSProperties {
  return { "--rank-index": index } as React.CSSProperties;
}
