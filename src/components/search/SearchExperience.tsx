"use client";

import { useSearchExperience } from "@/hooks";
import { SearchBar } from "./SearchBar";
import { FilterPanel } from "./FilterPanel";
import { ResultsGrid } from "./ResultsGrid";
import { Pagination } from "./Pagination";
import { ResultsSkeleton, EmptyState, ErrorState } from "@/components/states";

export function SearchExperience(): React.ReactElement {
  const {
    state,
    resultQuery,
    data,
    isLoading,
    error,
    facets,
    totalItems,
    showInitialSkeleton,
    showEmpty,
    patch,
    goToPage,
    reset,
  } = useSearchExperience();

  return (
    <div className="space-y-6">
      <SearchBar value={state.q} onChange={(q) => patch({ q })} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <FilterPanel
          state={state}
          facets={facets}
          onPatch={patch}
          onReset={reset}
        />

        <section aria-live="polite" className="min-w-0 space-y-4">
          {data !== null && !showInitialSkeleton && (
            <p className="text-sm text-gray-600">
              {totalItems.toLocaleString("en-GB")}{" "}
              {totalItems === 1 ? "product" : "products"}
              {resultQuery && <> for “{resultQuery}”</>}
            </p>
          )}

          {error && data !== null && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
            >
              Couldn’t refresh results: {error}
            </div>
          )}

          {showInitialSkeleton ? (
            <ResultsSkeleton />
          ) : error && data === null ? (
            <ErrorState message={error} onRetry={() => patch({})} />
          ) : showEmpty ? (
            <EmptyState query={resultQuery} onReset={reset} />
          ) : data !== null ? (
            <div className={isLoading ? "opacity-60 transition-opacity" : undefined}>
              <ResultsGrid products={data.data} />
              <div className="mt-8">
                <Pagination
                  pagination={data.pagination}
                  onPageChange={goToPage}
                />
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
