import { Suspense } from "react";
import { SearchExperience } from "@/components/search/SearchExperience";

export default function HomePage(): React.ReactElement {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Healf Product Search
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Search and filter the catalogue. All search runs server-side.
        </p>
      </header>

      <Suspense fallback={null}>
        <SearchExperience />
      </Suspense>
    </main>
  );
}
