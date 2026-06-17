import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/data/loader";
import { parseProductQuery } from "@/lib/api/schema";
import { queryProducts } from "@/lib/search/query";
import type {
  ApiErrorResponse,
  ProductsResponse,
} from "@/lib/api/contract";


 // force Node runtime as the loader reads from the file system
export const runtime = "nodejs";

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);

  // validate
  const parsed = parseProductQuery(searchParams);
  if (!parsed.success) {
    const body: ApiErrorResponse = {
      error: {
        code: "INVALID_QUERY",
        message: "One or more query parameters are invalid.",
        issues: parsed.issues,
      },
    };
    return NextResponse.json(body, { status: 400 });
  }

  try {
    // load memoised catalogue
    const catalog = await getCatalog();

    // run search filter and sort and paginate over the cache products.
    const { items, totalItems } = queryProducts(catalog.products, parsed.params);

    const { page, pageSize } = parsed.params;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    const body: ProductsResponse = {
      data: items,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      facets: {
        vendors: catalog.vendors,
        priceRange: catalog.priceRange,
      },
      meta: {
        q: parsed.params.q,
        vendors: parsed.params.vendors,
        minPrice: parsed.params.minPrice,
        maxPrice: parsed.params.maxPrice,
        inStockOnly: parsed.params.inStockOnly,
        sort: parsed.params.sort,
      },
    };

    return NextResponse.json(body, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("[/api/products] Unexpected error:", error);
    const body: ApiErrorResponse = {
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to load products. Please try again.",
      },
    };
    return NextResponse.json(body, { status: 500 });
  }
}
