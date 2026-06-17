// shown when a filter combination returns zero products
export function EmptyState({
  query,
  onReset,
}: {
  query: string;
  onReset: () => void;
}): React.ReactElement {
  return (
    <div className="rounded-lg border border-dashed border-gray-300 bg-white py-16 text-center">
      <p className="text-lg font-medium text-gray-900">No products found</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
        {query.trim()
          ? `Nothing matched “${query.trim()}”. Try a different search or relax your filters.`
          : "No products match the current filters."}
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-4 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        Clear search and filters
      </button>
    </div>
  );
}
