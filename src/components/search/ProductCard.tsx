/* eslint-disable @next/next/no-img-element */
import type { Product } from "@/lib/data/types";
import { formatPriceRange } from "@/lib/format";

// we use a plain <img> (with lazy loading) rather than next/image
// to avoid optimization config for an external Shopify CDN.
export function ProductCard({ product }: { product: Product }): React.ReactElement {
  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-md">
      <div className="relative aspect-square w-full bg-gray-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
            No image
          </div>
        )}
        {!product.inStock && (
          <span className="absolute left-2 top-2 rounded bg-gray-900/80 px-2 py-0.5 text-xs font-medium text-white">
            Out of stock
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-brand">
          {product.vendor}
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm font-medium text-gray-900">
          {product.title}
        </h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-xs text-gray-500">
            {product.description}
          </p>
        )}
        <p className="mt-auto pt-3 text-sm font-semibold text-gray-900">
          {formatPriceRange(product)}
        </p>
      </div>
    </article>
  );
}
