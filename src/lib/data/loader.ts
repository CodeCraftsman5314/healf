import { readFile } from "node:fs/promises";
import path from "node:path";
import Papa from "papaparse";
import { normalizeRow } from "./normalize";
import type { Product, RawProductRow } from "./types";

export interface Catalog {
  // all active and normalised products
  products: readonly Product[];
  // different vendors with product counts
  vendors: ReadonlyArray<{ value: string; count: number }>;
  priceRange: { min: number; max: number };
}

const CSV_PATH = path.join(process.cwd(), "data", "products.csv");

let catalogPromise: Promise<Catalog> | null = null;

// sorted by count decreasing order then name for tie
function buildVendorFacets(
  products: readonly Product[],
): ReadonlyArray<{ value: string; count: number }> {
  const counts = new Map<string, number>();
  for (const product of products) {
    counts.set(product.vendor, (counts.get(product.vendor) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

function buildPriceRange(products: readonly Product[]): {
  min: number;
  max: number;
} {
  if (products.length === 0) return { min: 0, max: 0 };
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const product of products) {
    if (product.priceMin < min) min = product.priceMin;
    if (product.priceMax > max) max = product.priceMax;
  }
  return { min, max };
}

async function buildCatalog(): Promise<Catalog> {
  const csv = await readFile(CSV_PATH, "utf-8");

  const parsed = Papa.parse<RawProductRow>(csv, {
    header: true,
    skipEmptyLines: true,
  });

  const products: Product[] = [];
  for (const row of parsed.data) {
    const product = normalizeRow(row);
    if (product !== null) products.push(product);
  }

  return {
    products,
    vendors: buildVendorFacets(products),
    priceRange: buildPriceRange(products),
  };
}

// returns shared, memoized catalogue on every request 
// so the first call parses all later calls reuse 
// the same promise
export function getCatalog(): Promise<Catalog> {
  if (catalogPromise === null) {
    catalogPromise = buildCatalog().catch((error: unknown) => {
      catalogPromise = null;
      throw error;
    });
  }
  return catalogPromise;
}
