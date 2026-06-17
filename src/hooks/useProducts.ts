import { useEffect, useRef, useState } from "react";
import type {
  ApiErrorResponse,
  ProductsResponse,
} from "@/lib/api/contract";

interface UseProductsState {
  data: ProductsResponse | null;
  isLoading: boolean;
  error: string | null;
}

async function fetchProducts(
  queryString: string,
  signal: AbortSignal,
): Promise<ProductsResponse> {
  const response = await fetch(`/api/products?${queryString}`, { signal });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | ApiErrorResponse
      | null;
    throw new Error(body?.error.message ?? `Request failed (${response.status}).`);
  }

  return (await response.json()) as ProductsResponse;
}

export function useProducts(queryString: string): UseProductsState {
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // preserve last data so we not show blank page on re-fetch
  const lastData = useRef<ProductsResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetchProducts(queryString, controller.signal)
      .then((response) => {
        lastData.current = response;
        setData(response);
        setError(null);
      })
      .catch((err: unknown) => {
        // abort old requests don't show as errors.
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setData(lastData.current);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [queryString]); // run on query change

  return { data, isLoading, error };
}
