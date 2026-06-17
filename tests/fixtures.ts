import type { Product } from "@/lib/data/types";

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "1",
    title: "Magnesium Glycinate",
    handle: "magnesium-glycinate",
    vendor: "Thorne",
    productType: "Vitamins & Supplements",
    description: "A highly absorbable form of magnesium for sleep and recovery.",
    priceMin: 29.99,
    priceMax: 29.99,
    currency: "GBP",
    inStock: true,
    imageUrl: null,
    url: null,
    createdAt: "2024-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export const products: Product[] = [
  makeProduct({
    id: "1",
    title: "Magnesium Glycinate",
    vendor: "Thorne",
    description: "Absorbable magnesium for sleep.",
    priceMin: 29.99,
    priceMax: 29.99,
    inStock: true,
    createdAt: "2024-01-01T00:00:00.000Z",
  }),
  makeProduct({
    id: "2",
    title: "Vitamin D3 / K2",
    vendor: "Pure Encapsulations",
    description: "Supports bone health and immunity.",
    priceMin: 19.5,
    priceMax: 19.5,
    inStock: false,
    createdAt: "2024-03-01T00:00:00.000Z",
  }),
  makeProduct({
    id: "3",
    title: "Whey Protein Isolate",
    vendor: "Transparent Labs",
    description: "Grass-fed whey with magnesium and electrolytes.",
    priceMin: 49.0,
    priceMax: 59.0,
    inStock: true,
    createdAt: "2024-02-01T00:00:00.000Z",
  }),
  makeProduct({
    id: "4",
    title: "Oura Ring Gen 3",
    vendor: "Oura Ring",
    description: "Sleep and recovery tracking wearable.",
    priceMin: 299.0,
    priceMax: 349.0,
    inStock: true,
    createdAt: "2024-04-01T00:00:00.000Z",
  }),
];
