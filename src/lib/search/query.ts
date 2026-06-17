import type { Product } from "@/lib/data/types";

export type SortOption = "relevance" | "price_asc" | "price_desc" | "newest";

export const SORT_OPTIONS: readonly SortOption[] = [
  "relevance",
  "price_asc",
  "price_desc",
  "newest",
];

export interface QueryParams {
  q: string;
  vendors: readonly string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStockOnly: boolean;
  sort: SortOption;
  page: number;
  pageSize: number;
}

export interface QueryResult {
  items: Product[];
  totalItems: number;
}

const FIELD_WEIGHT = { title: 3, vendor: 2, description: 1 } as const;
// extra credit when the title starts with a matching term 
const TITLE_PREFIX_BONUS = 2;

function tokenize(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}


function scoreProduct(product: Product, terms: readonly string[]): number | null {
  const title = product.title.toLowerCase();
  const vendor = product.vendor.toLowerCase();
  const description = product.description.toLowerCase();

  let score = 0;
  for (const term of terms) {
    let termMatched = false;

    if (title.includes(term)) {
      score += FIELD_WEIGHT.title;
      if (title.startsWith(term)) score += TITLE_PREFIX_BONUS;
      termMatched = true;
    }
    if (vendor.includes(term)) {
      score += FIELD_WEIGHT.vendor;
      termMatched = true;
    }
    if (description.includes(term)) {
      score += FIELD_WEIGHT.description;
      termMatched = true;
    }

    if (!termMatched) return null;
  }
  return score;
}

// apply other filters such as vendor, price range, availability)
function matchesFilters(product: Product, params: QueryParams): boolean {
  if (params.inStockOnly && !product.inStock) return false;

  if (params.vendors.length > 0 && !params.vendors.includes(product.vendor)) {
    return false;
  }

  if (params.minPrice !== null && product.priceMax < params.minPrice) return false;
  if (params.maxPrice !== null && product.priceMin > params.maxPrice) return false;

  return true;
}

// newest first, by ISO creation timestamp
function byNewest(a: Product, b: Product): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function sortProducts(
  scored: ReadonlyArray<{ product: Product; score: number }>,
  sort: SortOption,
  hasQuery: boolean,
): Product[] {
  const copy = [...scored];
  switch (sort) {
    case "price_asc":
      copy.sort(
        (a, b) =>
          a.product.priceMin - b.product.priceMin ||
          byNewest(a.product, b.product),
      );
      break;
    case "price_desc":
      copy.sort(
        (a, b) =>
          b.product.priceMin - a.product.priceMin ||
          byNewest(a.product, b.product),
      );
      break;
    case "newest":
      copy.sort((a, b) => byNewest(a.product, b.product));
      break;
    case "relevance":
    default:
      if (hasQuery) {
        copy.sort((a, b) => b.score - a.score || byNewest(a.product, b.product));
      } else {
        copy.sort((a, b) => byNewest(a.product, b.product));
      }
      break;
  }
  return copy.map((entry) => entry.product);
}

// run full query, search then filter then sort and paginate
// returns the requested page plus the total count of matches
export function queryProducts(
  products: readonly Product[],
  params: QueryParams,
): QueryResult {
  const terms = tokenize(params.q);
  const hasQuery = terms.length > 0;

  const matched: Array<{ product: Product; score: number }> = [];
  for (const product of products) {
    if (!matchesFilters(product, params)) continue;

    if (hasQuery) {
      const score = scoreProduct(product, terms);
      if (score === null) continue;
      matched.push({ product, score });
    } else {
      matched.push({ product, score: 0 });
    }
  }

  const sorted = sortProducts(matched, params.sort, hasQuery);

  const totalItems = sorted.length;
  const start = (params.page - 1) * params.pageSize;
  const items = sorted.slice(start, start + params.pageSize);

  return { items, totalItems };
}
