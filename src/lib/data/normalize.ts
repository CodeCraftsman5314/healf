import type { Product, ProductStatus, RawProductRow } from "./types";

const VALID_STATUSES: ReadonlySet<string> = new Set<ProductStatus>([
  "ACTIVE",
  "ARCHIVED",
  "DRAFT",
]);

interface PriceRange {
  min: number;
  max: number;
  currency: string;
}

const DEFAULT_CURRENCY = "GBP";
// parse the JSON safely
function safeJsonParse(value: string): unknown {
  if (!value || !value.trim()) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

// convert unknown JSON value to a finite number or null
function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

// extract min/max price then currency from the PRICE_RANGE_V2 JSON column
function parsePriceRange(raw: string): PriceRange | null {
  const parsed = safeJsonParse(raw);
  if (parsed === null || typeof parsed !== "object") return null;

  const obj = parsed as Record<string, unknown>;
  const minNode = obj.min_variant_price as Record<string, unknown> | undefined;
  const maxNode = obj.max_variant_price as Record<string, unknown> | undefined;

  const min = asFiniteNumber(minNode?.amount);
  const max = asFiniteNumber(maxNode?.amount);
  if (min === null && max === null) return null;

  const currency =
    (typeof minNode?.currency_code === "string" && minNode.currency_code) ||
    (typeof maxNode?.currency_code === "string" && maxNode.currency_code) ||
    DEFAULT_CURRENCY;

  const resolvedMin = min ?? (max as number);
  const resolvedMax = max ?? (min as number);
  return { min: resolvedMin, max: resolvedMax, currency };
}

// extract the CDN image URL out of the FEATURED_IMAGE JSON column
function parseImageUrl(raw: string): string | null {
  const parsed = safeJsonParse(raw);
  if (parsed === null || typeof parsed !== "object") return null;
  const url = (parsed as Record<string, unknown>).url;
  return typeof url === "string" && url.startsWith("http") ? url : null;
}

// strip HTML tags
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function parseStatus(raw: string): ProductStatus | null {
  const upper = raw.trim().toUpperCase();
  return VALID_STATUSES.has(upper) ? (upper as ProductStatus) : null;
}

export function normalizeRow(row: RawProductRow): Product | null {
  const id = row.ID?.trim();
  const title = row.TITLE?.trim();
  const vendor = row.VENDOR?.trim();
  if (!id || !title || !vendor) return null;

  if (row.IS_GIFT_CARD?.trim().toLowerCase() === "true") return null;

  const status = parseStatus(row.STATUS ?? "");
  if (status !== "ACTIVE") return null;

  const price = parsePriceRange(row.PRICE_RANGE_V2 ?? "");
  if (price === null) return null;

  const totalInventory = asFiniteNumber(row.TOTAL_INVENTORY) ?? 0;
  const productType = row.PRODUCT_TYPE?.trim() || null;
  const onlineUrl = row.ONLINE_STORE_URL?.trim() || null;

  return {
    id,
    title,
    handle: row.HANDLE?.trim() ?? "",
    vendor,
    productType,
    description: stripHtml(row.DESCRIPTION ?? ""),
    priceMin: price.min,
    priceMax: price.max,
    currency: price.currency,
    inStock: totalInventory > 0,
    imageUrl: parseImageUrl(row.FEATURED_IMAGE ?? ""),
    url: onlineUrl,
    createdAt: row.CREATED_AT?.trim() ?? "",
  };
}
