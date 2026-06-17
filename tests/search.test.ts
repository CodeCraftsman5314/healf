import { describe, expect, it } from "vitest";
import { queryProducts, type QueryParams } from "@/lib/search/query";
import { products } from "./fixtures";

function params(overrides: Partial<QueryParams> = {}): QueryParams {
  return {
    q: "",
    vendors: [],
    minPrice: null,
    maxPrice: null,
    inStockOnly: false,
    sort: "relevance",
    page: 1,
    pageSize: 20,
    ...overrides,
  };
}

describe("queryProducts — search", () => {
  it("matches case-insensitively across the title", () => {
    const { items, totalItems } = queryProducts(products, params({ q: "MAGNESIUM" }));
    expect(totalItems).toBe(2);
    expect(items[0]?.title).toBe("Magnesium Glycinate");
  });

  it("supports partial (substring) matches", () => {
    const { totalItems } = queryProducts(products, params({ q: "magn" }));
    expect(totalItems).toBe(2);
  });

  it("searches the vendor field", () => {
    const { items, totalItems } = queryProducts(products, params({ q: "oura" }));
    expect(totalItems).toBe(1);
    expect(items[0]?.id).toBe("4");
  });

  it("requires every term to match (AND semantics)", () => {
    const { totalItems } = queryProducts(products, params({ q: "magnesium ring" }));
    expect(totalItems).toBe(0);
  });

  it("ranks title matches above description-only matches", () => {
    const { items } = queryProducts(products, params({ q: "magnesium" }));
    expect(items.map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("returns everything for an empty query", () => {
    const { totalItems } = queryProducts(products, params({ q: "" }));
    expect(totalItems).toBe(products.length);
  });

  it("returns no matches for nonsense", () => {
    const { totalItems } = queryProducts(products, params({ q: "zzzzz" }));
    expect(totalItems).toBe(0);
  });
});

describe("queryProducts — filters", () => {
  it("filters by vendor", () => {
    const { items, totalItems } = queryProducts(
      products,
      params({ vendors: ["Thorne"] }),
    );
    expect(totalItems).toBe(1);
    expect(items[0]?.vendor).toBe("Thorne");
  });

  it("filters by multiple vendors (OR within the filter)", () => {
    const { totalItems } = queryProducts(
      products,
      params({ vendors: ["Thorne", "Oura Ring"] }),
    );
    expect(totalItems).toBe(2);
  });

  it("filters in-stock only", () => {
    const { totalItems } = queryProducts(products, params({ inStockOnly: true }));
    expect(totalItems).toBe(3);
  });

  it("filters by minimum price", () => {
    const { totalItems } = queryProducts(products, params({ minPrice: 50 }));
    expect(totalItems).toBe(2);
  });

  it("filters by maximum price", () => {
    const { totalItems } = queryProducts(products, params({ maxPrice: 30 }));
    expect(totalItems).toBe(2);
  });

  it("combines search and filters", () => {
    const { totalItems } = queryProducts(
      products,
      params({ q: "magnesium", inStockOnly: true }),
    );
    expect(totalItems).toBe(2);
  });
});

describe("queryProducts — sort", () => {
  it("sorts by price ascending", () => {
    const { items } = queryProducts(products, params({ sort: "price_asc" }));
    expect(items.map((p) => p.priceMin)).toEqual([19.5, 29.99, 49, 299]);
  });

  it("sorts by price descending", () => {
    const { items } = queryProducts(products, params({ sort: "price_desc" }));
    expect(items.map((p) => p.priceMin)).toEqual([299, 49, 29.99, 19.5]);
  });

  it("sorts by newest", () => {
    const { items } = queryProducts(products, params({ sort: "newest" }));
    expect(items.map((p) => p.id)).toEqual(["4", "2", "3", "1"]);
  });
});

describe("queryProducts — pagination", () => {
  it("returns the requested page and a stable total", () => {
    const first = queryProducts(products, params({ pageSize: 2, page: 1 }));
    const second = queryProducts(products, params({ pageSize: 2, page: 2 }));
    expect(first.items).toHaveLength(2);
    expect(second.items).toHaveLength(2);
    expect(first.totalItems).toBe(4);
    const ids = new Set([...first.items, ...second.items].map((p) => p.id));
    expect(ids.size).toBe(4);
  });

  it("returns an empty page past the end without error", () => {
    const { items, totalItems } = queryProducts(
      products,
      params({ pageSize: 2, page: 99 }),
    );
    expect(items).toHaveLength(0);
    expect(totalItems).toBe(4);
  });
});
