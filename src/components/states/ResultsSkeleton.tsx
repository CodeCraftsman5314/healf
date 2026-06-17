// a placeholder shown while the first result set loads

export function ResultsSkeleton({ count = 8 }: { count?: number }): React.ReactElement {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-lg border border-gray-200 bg-white p-4"
        >
          <div className="mb-3 aspect-square w-full rounded bg-gray-200" />
          <div className="mb-2 h-3 w-1/3 rounded bg-gray-200" />
          <div className="mb-2 h-4 w-3/4 rounded bg-gray-200" />
          <div className="h-4 w-1/4 rounded bg-gray-200" />
        </div>
      ))}
    </div>
  );
}
