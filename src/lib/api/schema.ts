import { z } from "zod";
import { SORT_OPTIONS, type QueryParams } from "@/lib/search/query";

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

const querySchema = z
  .object({
    q: z.string().trim().max(200).default(""),
    vendor: z.array(z.string().trim().min(1)).default([]),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    inStock: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .default("false"),
    sort: z.enum(SORT_OPTIONS as [string, ...string[]]).default("relevance"),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_PAGE_SIZE)
      .default(DEFAULT_PAGE_SIZE),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: "minPrice must be less than or equal to maxPrice", path: ["minPrice"] },
  );

export type ParsedQuery = z.infer<typeof querySchema>;

export interface QueryValidationIssue {
  path: string;
  message: string;
}

export type ParseResult =
  | { success: true; params: QueryParams }
  | { success: false; issues: QueryValidationIssue[] };

export function parseProductQuery(searchParams: URLSearchParams): ParseResult {
  const raw = {
    q: searchParams.get("q") ?? undefined,
    vendor: searchParams.getAll("vendor"),
    minPrice: searchParams.get("minPrice") ?? undefined,
    maxPrice: searchParams.get("maxPrice") ?? undefined,
    inStock: searchParams.get("inStock") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  };

  const result = querySchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return { success: false, issues };
  }

  const data = result.data;
  return {
    success: true,
    params: {
      q: data.q,
      vendors: data.vendor,
      minPrice: data.minPrice ?? null,
      maxPrice: data.maxPrice ?? null,
      inStockOnly: data.inStock,
      sort: data.sort as QueryParams["sort"],
      page: data.page,
      pageSize: data.pageSize,
    },
  };
}
