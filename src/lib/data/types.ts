
export type ProductStatus = "ACTIVE" | "ARCHIVED" | "DRAFT";

export interface RawProductRow {
  ID: string;
  TITLE: string;
  HANDLE: string;
  VENDOR: string;
  PRODUCT_TYPE: string;
  STATUS: string;
  DESCRIPTION: string;
  TAGS: string;
  IS_GIFT_CARD: string;
  TOTAL_INVENTORY: string;
  PRICE_RANGE_V2: string;
  FEATURED_IMAGE: string;
  ONLINE_STORE_URL: string;
  CREATED_AT: string;
}

export interface Product {
  id: string;
  title: string;
  handle: string;
  vendor: string;
  productType: string | null;
  description: string;
  priceMin: number;
  priceMax: number;
  currency: string;
  inStock: boolean;
  imageUrl: string | null;
  url: string | null;
  createdAt: string;
}
