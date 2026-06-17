import type { SortOption } from "./query";

export interface SearchState {
  q: string;
  vendors: string[];
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  sort: SortOption;
  page: number;
}

export const DEFAULT_SEARCH_STATE: SearchState = {
  q: "",
  vendors: [],
  minPrice: "",
  maxPrice: "",
  inStock: false,
  sort: "relevance",
  page: 1,
};

const VALID_SORTS: readonly SortOption[] = [
  "relevance",
  "price_asc",
  "price_desc",
  "newest",
];

function isSortOption(value: string): value is SortOption {
  return (VALID_SORTS as readonly string[]).includes(value);
}

// URL params to state conversion, fall back to default
export function searchStateFromParams(params: URLSearchParams): SearchState {
  const sort = params.get("sort");
  const pageRaw = Number(params.get("page"));

  return {
    q: params.get("q") ?? "",
    vendors: params.getAll("vendor"),
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
    inStock: params.get("inStock") === "true",
    sort: sort && isSortOption(sort) ? sort : "relevance",
    page: Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1,
  };
}

export function searchStateToQueryString(state: SearchState): string {
  const params = new URLSearchParams();

  if (state.q.trim()) params.set("q", state.q.trim());
  for (const vendor of state.vendors) params.append("vendor", vendor);
  if (state.minPrice.trim()) params.set("minPrice", state.minPrice.trim());
  if (state.maxPrice.trim()) params.set("maxPrice", state.maxPrice.trim());
  if (state.inStock) params.set("inStock", "true");
  if (state.sort !== "relevance") params.set("sort", state.sort);
  if (state.page > 1) params.set("page", String(state.page));

  return params.toString();
}
