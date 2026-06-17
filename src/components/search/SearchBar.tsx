"use client";

export function SearchBar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}): React.ReactElement {
  return (
    <div className="relative">
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search products, brands, descriptions…"
        aria-label="Search products"
        className="w-full rounded-lg border border-gray-300 bg-white py-3 pl-4 pr-4 text-sm shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
      />
    </div>
  );
}
