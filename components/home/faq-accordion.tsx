"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: readonly FaqItem[];
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div data-anim="faq-list" className="space-y-2.5 sm:space-y-3">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const buttonId = `faq-trigger-${index}`;
        const panelId = `faq-panel-${index}`;
        const num = String(index + 1).padStart(2, "0");

        return (
          <div
            key={item.question}
            data-anim="faq-item"
            className={cn(
              "glass overflow-hidden rounded-[1.25rem] transition-colors duration-300 sm:rounded-[1.5rem]",
              isOpen
                ? "border-sky-200/35 bg-white/[0.08]"
                : "border-white/15 hover:border-sky-200/25 hover:bg-white/[0.06]",
            )}
          >
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left min-[400px]:px-5 sm:gap-4 sm:px-7 sm:py-6"
              >
                <span className="flex min-w-0 items-baseline gap-3 sm:gap-5">
                  <span
                    aria-hidden
                    className="font-mono text-xs font-medium tracking-[0.14em] text-sky-200/65"
                  >
                    {num}
                  </span>
                  <span className="font-sans text-[0.9375rem] font-bold tracking-[-0.02em] text-balance text-white min-[400px]:text-base sm:text-lg lg:text-xl">
                    {item.question}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full border transition-all duration-300",
                    isOpen
                      ? "rotate-45 border-sky-200/45 bg-sky-200/15 text-white"
                      : "border-white/15 bg-white/[0.04] text-sky-100/80",
                  )}
                >
                  <Plus className="size-4" />
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-4 pt-0 pb-5 pl-[2.6rem] text-sm leading-relaxed text-sky-100/85 min-[400px]:px-5 min-[400px]:pl-[2.85rem] sm:px-7 sm:pb-7 sm:pl-[4.35rem] sm:text-base">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
