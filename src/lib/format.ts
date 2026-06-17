import type { Product } from "@/lib/data/types";

export function formatPriceRange(product: Product): string {
  const formatter = new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: product.currency,
  });
  if (product.priceMin === product.priceMax) {
    return formatter.format(product.priceMin);
  }
  return `${formatter.format(product.priceMin)} – ${formatter.format(product.priceMax)}`;
}
