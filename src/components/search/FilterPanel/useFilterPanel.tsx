import { useCallback, useMemo, useState } from "react";
import type { Facets } from "@/lib/api";
import type { SearchState } from "@/lib/search";

const VENDOR_VISIBLE_LIMIT = 12;

interface UseFilterPanelOptions {
  vendors: string[];
  facets: Facets | null;
  onPatch: (patch: Partial<SearchState>) => void;
}

interface UseFilterPanelResult {
  vendorFilter: string;
  setVendorFilter: (value: string) => void;
  visibleVendors: Facets["vendors"];
  toggleVendor: (vendor: string) => void;
}

export function useFilterPanel({
  vendors,
  facets,
  onPatch,
}: UseFilterPanelOptions): UseFilterPanelResult {
  const [vendorFilter, setVendorFilter] = useState("");

  const visibleVendors = useMemo(() => {
    const all = facets?.vendors ?? [];
    const needle = vendorFilter.trim().toLowerCase();
    const matched = needle
      ? all.filter((vendor) => vendor.value.toLowerCase().includes(needle))
      : all;

    return matched.slice(0, VENDOR_VISIBLE_LIMIT);
  }, [facets?.vendors, vendorFilter]);

  const toggleVendor = useCallback(
    (vendor: string): void => {
      const next = vendors.includes(vendor)
        ? vendors.filter((value) => value !== vendor)
        : [...vendors, vendor];

      onPatch({ vendors: next });
    },
    [onPatch, vendors],
  );

  return { vendorFilter, setVendorFilter, visibleVendors, toggleVendor };
}
