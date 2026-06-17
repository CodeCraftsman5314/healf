"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProductsResponse } from "@/lib/api";
import {
  DEFAULT_SEARCH_STATE,
  searchStateFromParams,
  searchStateToQueryString,
  type SearchState,
} from "@/lib/search";
import { useDebounce } from "@/hooks/useDebounce";
import { useProducts } from "@/hooks/useProducts";

const SEARCH_DEBOUNCE_MS = 300;

export interface UseSearchExperienceResult {
  state: SearchState;
  effectiveState: SearchState;
  resultQuery: string;
  data: ProductsResponse | null;
  isLoading: boolean;
  error: string | null;
  facets: ProductsResponse["facets"] | null;
  totalItems: number;
  showInitialSkeleton: boolean;
  showEmpty: boolean;
  patch: (changes: Partial<SearchState>) => void;
  goToPage: (page: number) => void;
  reset: () => void;
}

export function useSearchExperience(): UseSearchExperienceResult {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [state, setState] = useState<SearchState>(() =>
    searchStateFromParams(new URLSearchParams(searchParams.toString())),
  );

  const debouncedQuery = useDebounce(state.q, SEARCH_DEBOUNCE_MS);
  const effectiveState = useMemo<SearchState>(
    () => ({ ...state, q: debouncedQuery }),
    [state, debouncedQuery],
  );

  const queryString = useMemo(
    () => searchStateToQueryString(effectiveState),
    [effectiveState],
  );

  const { data, isLoading, error } = useProducts(queryString);

  useEffect(() => {
    const target = queryString ? `/?${queryString}` : "/";
    router.replace(target, { scroll: false });
  }, [queryString, router]);

  const patch = useCallback((changes: Partial<SearchState>): void => {
    setState((current) => ({ ...current, ...changes, page: 1 }));
  }, []);

  const goToPage = useCallback((page: number): void => {
    setState((current) => ({ ...current, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const reset = useCallback((): void => {
    setState(DEFAULT_SEARCH_STATE);
  }, []);

  const facets = data?.facets ?? null;
  const totalItems = data?.pagination.totalItems ?? 0;
  const resultQuery = effectiveState.q.trim();
  const showInitialSkeleton = isLoading && data === null;
  const showEmpty = !isLoading && !error && data !== null && totalItems === 0;

  return {
    state,
    effectiveState,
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
  };
}
