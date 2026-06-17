import type { Product } from "@/lib/data/types";
import { ProductCard } from "./ProductCard";

// product cards
export function ResultsGrid({
  products,
}: {
  products: readonly Product[];
}): React.ReactElement {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
