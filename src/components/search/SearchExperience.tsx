"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useProducts } from "@/hooks/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import {
  DEFAULT_SEARCH_STATE,
  searchStateFromParams,
  searchStateToQueryString,
  type SearchState,
} from "@/lib/search/url";
import { SearchBar } from "./SearchBar";
import { FilterPanel } from "./FilterPanel";
import { ResultsGrid } from "./ResultsGrid";
import { Pagination } from "./Pagination";
import { ResultsSkeleton } from "@/components/states/ResultsSkeleton";
import { EmptyState } from "@/components/states/EmptyState";
import { ErrorState } from "@/components/states/ErrorState";

const SEARCH_DEBOUNCE_MS = 300;

export function SearchExperience(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();

  // sync state from URL
  const [state, setState] = useState<SearchState>(() =>
    searchStateFromParams(new URLSearchParams(searchParams.toString())),
  );

  // text query debouncing
  const debouncedQuery = useDebounce(state.q, SEARCH_DEBOUNCE_MS);
  const effectiveState = useMemo<SearchState>(
    () => ({ ...state, q: debouncedQuery }),
    [state, debouncedQuery],
  );

  // derive query string for API from state
  const queryString = useMemo(
    () => searchStateToQueryString(effectiveState),
    [effectiveState],
  );

  // fetch products
  const { data, isLoading, error } = useProducts(queryString);

  // sync URL from state
  useEffect(() => {
    const target = queryString ? `/?${queryString}` : "/";
    router.replace(target, { scroll: false });
  }, [queryString, router]);

  // reset page to 1
  const patch = (changes: Partial<SearchState>): void => {
    setState((current) => ({ ...current, ...changes, page: 1 }));
  };
  const goToPage = (page: number): void => {
    setState((current) => ({ ...current, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = (): void => setState(DEFAULT_SEARCH_STATE);

  const facets = data?.facets ?? null;
  const totalItems = data?.pagination.totalItems ?? 0;
  const showInitialSkeleton = isLoading && data === null;
  const showEmpty = !isLoading && !error && data !== null && totalItems === 0;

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
              {effectiveState.q.trim() && (
                <> for “{effectiveState.q.trim()}”</>
              )}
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
            <EmptyState query={effectiveState.q} onReset={reset} />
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
