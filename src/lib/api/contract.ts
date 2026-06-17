import type { Product } from "@/lib/data/types";
import type { SortOption } from "@/lib/search/query";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// filter facets, so the client can build its controls from one response
export interface Facets {
  vendors: ReadonlyArray<{ value: string; count: number }>;
  priceRange: { min: number; max: number };
}

export interface AppliedQuery {
  q: string;
  vendors: readonly string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sort: SortOption;
}

export interface ProductsResponse {
  data: Product[];
  pagination: PaginationMeta;
  facets: Facets;
  meta: AppliedQuery;
}

export interface ApiErrorResponse {
  error: {
    code: "INVALID_QUERY" | "INTERNAL_ERROR";
    message: string;
    issues?: ReadonlyArray<{ path: string; message: string }>;
  };
}
