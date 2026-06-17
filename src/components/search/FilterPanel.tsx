"use client";

import { useMemo, useState } from "react";
import type { Facets } from "@/lib/api/contract";
import type { SortOption } from "@/lib/search/query";
import type { SearchState } from "@/lib/search/url";

// labels for the sort options
const SORT_LABELS: Record<SortOption, string> = {
  relevance: "Relevance",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  newest: "Newest",
};

const VENDOR_VISIBLE_LIMIT = 12;

interface FilterPanelProps {
  state: SearchState;
  facets: Facets | null;
  onPatch: (patch: Partial<SearchState>) => void;
  onReset: () => void;
}

export function FilterPanel({
  state,
  facets,
  onPatch,
  onReset,
}: FilterPanelProps): React.ReactElement {
  const [vendorFilter, setVendorFilter] = useState("");

  const vendors = facets?.vendors;
  const visibleVendors = useMemo(() => {
    const all = vendors ?? [];
    const needle = vendorFilter.trim().toLowerCase();
    const matched = needle
      ? all.filter((v) => v.value.toLowerCase().includes(needle))
      : all;
    return matched.slice(0, VENDOR_VISIBLE_LIMIT);
  }, [vendors, vendorFilter]);

  const toggleVendor = (vendor: string): void => {
    const next = state.vendors.includes(vendor)
      ? state.vendors.filter((v) => v !== vendor)
      : [...state.vendors, vendor];
    onPatch({ vendors: next });
  };

  return (
    <aside className="space-y-6 rounded-lg border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-brand hover:underline"
        >
          Reset
        </button>
      </div>

      <div>
        <label
          htmlFor="sort"
          className="mb-1 block text-xs font-medium text-gray-700"
        >
          Sort by
        </label>
        <select
          id="sort"
          value={state.sort}
          onChange={(event) => onPatch({ sort: event.target.value as SortOption })}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
        >
          {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
            <option key={option} value={option}>
              {SORT_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="mb-1 block text-xs font-medium text-gray-700">
          Price (£)
        </span>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={state.minPrice}
            onChange={(event) => onPatch({ minPrice: event.target.value })}
            placeholder="Min"
            aria-label="Minimum price"
            className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
          />
          <span className="text-gray-400">–</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={state.maxPrice}
            onChange={(event) => onPatch({ maxPrice: event.target.value })}
            placeholder="Max"
            aria-label="Maximum price"
            className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={state.inStock}
          onChange={(event) => onPatch({ inStock: event.target.checked })}
          className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand/30"
        />
        In stock only
      </label>

      <div>
        <span className="mb-1 block text-xs font-medium text-gray-700">
          Brand
        </span>
        <input
          type="search"
          value={vendorFilter}
          onChange={(event) => setVendorFilter(event.target.value)}
          placeholder="Filter brands…"
          aria-label="Filter brands"
          className="mb-2 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
        />
        <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
          {visibleVendors.length === 0 ? (
            <p className="text-xs text-gray-400">No matching brands.</p>
          ) : (
            visibleVendors.map((vendor) => (
              <label
                key={vendor.value}
                className="flex cursor-pointer items-center justify-between gap-2 text-sm text-gray-700"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={state.vendors.includes(vendor.value)}
                    onChange={() => toggleVendor(vendor.value)}
                    className="h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand/30"
                  />
                  <span className="line-clamp-1">{vendor.value}</span>
                </span>
                <span className="shrink-0 text-xs text-gray-400">
                  {vendor.count}
                </span>
              </label>
            ))
          )}
        </div>
        {state.vendors.length > 0 && (
          <p className="mt-2 text-xs text-gray-500">
            {state.vendors.length} selected
          </p>
        )}
      </div>
    </aside>
  );
}
