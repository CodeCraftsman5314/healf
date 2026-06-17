"use client";

import type { PaginationMeta } from "@/lib/api/contract";

// this is a page-based pagination control to shows prev/next and page
// numbers around the current page

export function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}): React.ReactElement | null {
  const { page, totalPages, hasPrevPage, hasNextPage } = pagination;
  if (totalPages <= 1) return null;

  const pageNumbers = windowedPages(page, totalPages);

  return (
    <nav
      className="flex items-center justify-center gap-1"
      aria-label="Pagination"
    >
      <PageButton
        label="Previous"
        disabled={!hasPrevPage}
        onClick={() => onPageChange(page - 1)}
      />
      {pageNumbers.map((entry, index) =>
        entry === "ellipsis" ? (
          <span key={`gap-${index}`} className="px-2 text-gray-400">
            …
          </span>
        ) : (
          <button
            key={entry}
            type="button"
            onClick={() => onPageChange(entry)}
            aria-current={entry === page ? "page" : undefined}
            className={
              entry === page
                ? "h-9 min-w-9 rounded-md bg-brand px-3 text-sm font-medium text-white"
                : "h-9 min-w-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
            }
          >
            {entry}
          </button>
        ),
      )}
      <PageButton
        label="Next"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
      />
    </nav>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function windowedPages(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b);

  const result: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const p of sorted) {
    if (previous && p - previous > 1) result.push("ellipsis");
    result.push(p);
    previous = p;
  }
  return result;
}
