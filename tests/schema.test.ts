import { describe, expect, it } from "vitest";
import { parseProductQuery } from "@/lib/api/schema";

function sp(query: string): URLSearchParams {
  return new URLSearchParams(query);
}

describe("parseProductQuery — defaults", () => {
  it("applies sensible defaults for an empty query string", () => {
    const result = parseProductQuery(sp(""));
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.params).toEqual({
      q: "",
      vendors: [],
      minPrice: null,
      maxPrice: null,
      inStockOnly: false,
      sort: "relevance",
      page: 1,
      pageSize: 20,
    });
  });
});

describe("parseProductQuery — coercion", () => {
  it("coerces numeric params and collects repeated vendors", () => {
    const result = parseProductQuery(
      sp("q=magnesium&vendor=Thorne&vendor=NOW+Foods&minPrice=10&maxPrice=50&inStock=true&page=2&pageSize=12"),
    );
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.params).toMatchObject({
      q: "magnesium",
      vendors: ["Thorne", "NOW Foods"],
      minPrice: 10,
      maxPrice: 50,
      inStockOnly: true,
      page: 2,
      pageSize: 12,
    });
  });
});

describe("parseProductQuery — validation", () => {
  it("rejects an inverted price range", () => {
    const result = parseProductQuery(sp("minPrice=100&maxPrice=10"));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.issues[0]?.path).toBe("minPrice");
  });

  it("rejects a negative price", () => {
    const result = parseProductQuery(sp("minPrice=-5"));
    expect(result.success).toBe(false);
  });

  it("rejects a non-positive page", () => {
    const result = parseProductQuery(sp("page=0"));
    expect(result.success).toBe(false);
  });

  it("rejects a pageSize over the cap", () => {
    const result = parseProductQuery(sp("pageSize=1000"));
    expect(result.success).toBe(false);
  });

  it("rejects an unknown sort value", () => {
    const result = parseProductQuery(sp("sort=cheapest"));
    expect(result.success).toBe(false);
  });
});
