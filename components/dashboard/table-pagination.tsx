"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function useDashboardPagination<T>(items: T[], resetKey: string, pageSize: number) {
  const [pagination, setPagination] = React.useState({ page: 1, resetKey, pageSize });
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const requestedPage =
    pagination.resetKey === resetKey && pagination.pageSize === pageSize
      ? pagination.page
      : 1;
  const currentPage = Math.min(requestedPage, pageCount);
  const start = (currentPage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  const setPage = React.useCallback(
    (page: number) => {
      setPagination({
        page: Math.min(Math.max(1, page), pageCount),
        resetKey,
        pageSize,
      });
    },
    [pageCount, pageSize, resetKey],
  );

  return {
    page: currentPage,
    pageCount,
    pageItems,
    pageSize,
    total: items.length,
    setPage,
  };
}

function pageNumbers(current: number, total: number) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
}

export function TablePagination({
  page,
  pageCount,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (total < pageSize) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const pages = pageNumbers(page, pageCount);

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-sky-100/70">
        {from}–{to} sur {total}
      </p>
      <div className="flex max-w-full flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 text-xs font-medium text-sky-100/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          <span className="hidden min-[380px]:inline">Précédent</span>
        </button>
        {pages.map((pageNumber, index) => {
          const previous = pages[index - 1];
          const showEllipsis = previous !== undefined && pageNumber - previous > 1;
          return (
            <React.Fragment key={pageNumber}>
              {showEllipsis && (
                <span className="px-1 text-xs text-sky-100/50" aria-hidden="true">
                  …
                </span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(pageNumber)}
                aria-current={pageNumber === page ? "page" : undefined}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-xl text-xs font-medium transition-colors",
                  pageNumber === page
                    ? "bg-white text-[#050a1a]"
                    : "border border-white/12 bg-white/[0.05] text-sky-100/80 hover:bg-white/10 hover:text-white",
                )}
              >
                {pageNumber}
              </button>
            </React.Fragment>
          );
        })}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 text-xs font-medium text-sky-100/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
        >
          <span className="hidden min-[380px]:inline">Suivant</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
