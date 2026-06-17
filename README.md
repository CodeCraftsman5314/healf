# Healf — Product Search & Filtering

A Next.js (App Router) app that serves a searchable, filterable product catalogue
from a provided Shopify product export (CSV). Search and filter logic runs
server-side behind a typed `/api/products` endpoint. The frontend only ever talks
to that API.

```
Browser  →  /api/products  →  query engine  →  in-memory catalogue  →  products.csv
(UI state)    (validate)       (pure logic)       (parsed once)         (data layer)
```

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000

npm test             # vitest: search engine + schema validation
npm run typecheck    # tsc --noEmit (strict)
npm run lint
npm run build && npm start
```

The data file lives at `data/products.csv` (the Shopify/Airbyte export: ~5,950
rows, 47 columns, all GBP).

---

## Architecture & decisions

### 1. Data layer: parse once, normalise, memoise

The source is a real Airbyte-extracted Shopify dump. 47 columns, JSON-encoded
cells (`PRICE_RANGE_V2`, `FEATURED_IMAGE`, `SEO`), embedded HTML bodies, a
duplicate `SEO` header, and a mix of `ACTIVE` / `ARCHIVED` / `DRAFT` rows.

It's parsed on the first request and then held in module scope as an immutable
`Catalog` ([`src/lib/data/loader.ts`](src/lib/data/loader.ts)). The data doesn't
change while the process is running, so a cache with no invalidation is fine here.
I cache the *promise* rather than the resolved value, so two requests hitting a
cold start share one parse instead of both parsing the file.

Why first-request and not build-time: it keeps the 51 MB source out of the client
bundle and the build output, and keeps the data layer a plain async function the
route can await. The parse cost is paid once.

Normalisation is the only bridge between the messy CSV and the domain model
([`normalize.ts`](src/lib/data/normalize.ts) → [`types.ts`](src/lib/data/types.ts)).
47 raw string columns collapse to a small typed `Product` (prices as numbers,
stock as a boolean, HTML stripped from descriptions), so the source schema never
leaks past this layer.

A couple of choices worth calling out:

- I used papaparse instead of splitting the file by hand. Some cells contain JSON
  and HTML with commas and newlines inside them, and a naive split corrupts them.
- Rows get dropped on the way in, for reasons: non-`ACTIVE` status (a storefront
  shouldn't show drafts or archived items), gift cards, and rows missing an
  id/title/vendor/price. That leaves 4,605 products.
- A single malformed row returns `null` and is skipped, so one bad cell can't fail
  the whole parse. A failed file read clears the cache so the next request retries.

### 2. API contract: `GET /api/products`

Designed as the contract a mobile app or a different frontend would consume
([`contract.ts`](src/lib/api/contract.ts)), not just what this UI happens to need.

**Request** (all optional):

| Param | Type | Notes |
|---|---|---|
| `q` | string | free text, ≤200 chars |
| `vendor` | string (repeatable) | `?vendor=Thorne&vendor=NOW+Foods` |
| `minPrice` / `maxPrice` | number | non-negative; `min ≤ max` enforced |
| `inStock` | `true`/`false` | in-stock only |
| `sort` | `relevance` \| `price_asc` \| `price_desc` \| `newest` | |
| `page` | int ≥ 1 | default 1 |
| `pageSize` | int 1–100 | default 20, capped |

**Response** is a self-describing envelope, so the client doesn't need a second
call to build its filters:

```jsonc
{
  "data":       [ /* Product[] */ ],
  "pagination": { "page", "pageSize", "totalItems", "totalPages", "hasNextPage", "hasPrevPage" },
  "facets":     { "vendors": [{ "value", "count" }], "priceRange": { "min", "max" } },
  "meta":       { "q", "vendors", "minPrice", "maxPrice", "inStockOnly", "sort" }
}
```

Input validation lives in [`schema.ts`](src/lib/api/schema.ts) using zod. It's the
one place untrusted strings become typed `QueryParams`, with coercion, bounds,
defaults, and a cross-field `min ≤ max` rule. Invalid input returns a 400 with
field-level `issues` rather than throwing, and there's a stable error envelope
(`INVALID_QUERY` / `INTERNAL_ERROR`) for the two failure modes.

Pagination is page-based. Offsetting into an in-memory array is the natural fit
for this dataset and maps directly onto a numbered pagination UI. (When cursors
win, and how I'd migrate, is in the Scaling section.) The full dataset is never
returned in one response.

The route ([`route.ts`](src/app/api/products/route.ts)) stays thin: validate,
load, query, assemble. The actual logic sits in the tested modules.

### 3. Search logic

Implemented server-side in [`query.ts`](src/lib/search/query.ts) as pure functions:
search, then filter, then sort, then paginate.

Matching is case-insensitive and partial (substring), across `title`, `vendor`,
and `description`. Multi-term queries use AND semantics: every term has to match
somewhere, which is what people expect when they type "magnesium powder".

Rather than flat filtering, results are ranked. A term in the title scores higher
than the same term in a description, with a small bonus when the title starts with
the term. So a search for "magnesium" puts the product actually called *Magnesium*
at the top instead of something that only mentions it in passing.

I left fuzzy matching out on purpose. For ~5k products, plain substring + token
matching is fast and predictable, and it avoids the false positives that
Levenshtein/trigram tends to introduce. If this needed typo tolerance it should
come from a real search index (see Scaling), not a distance function I'd have to
hand-tune.

### 4. Frontend

`page.tsx` is a thin server shell.
[`SearchExperience`](src/components/search/SearchExperience.tsx) is the one
stateful client component, and everything under it is presentational, so there's
no god component holding all the logic.

- `SearchExperience` owns the state and wiring. `SearchBar`, `FilterPanel`,
  `ResultsGrid`/`ProductCard`, `Pagination`, and the `states/*` components are all
  dumb and swappable.
- Search input is debounced (300 ms) via
  [`useDebounce`](src/hooks/useDebounce.ts), so typing stays responsive but we only
  fetch on the settled value. Filter toggles apply immediately.
- [`useProducts`](src/hooks/useProducts.ts) fetches with an AbortController, so a
  newer request cancels the one in flight and stale responses can't overwrite fresh
  ones. It also keeps the previous data on screen during a refetch, so paging and
  filtering don't flash an empty grid.
- Query, filters, and page are reflected in the URL
  ([`url.ts`](src/lib/search/url.ts)), so a view can be shared or reloaded.
  Defaults are omitted to keep the URL clean, and the encode/decode lives in one
  module so state and URL only have to agree in one place.
- The frontend never reads or searches the CSV. It only calls `/api/products`.

### 5. Loading & error states

These are part of the feature, not edge cases:

- Slow / first load shows a skeleton grid; a refetch dims the current results
  instead of clearing them.
- No results gets its own empty state with a one-click reset.
- An API error on first load shows a full error state with retry. An error during
  a refetch shows an inline banner while the existing results stay usable.
- An empty query is valid and returns the whole catalogue, paginated.
- Invalid input surfaces the 400's structured `issues`.

---

## What I left out, and why

- **Fuzzy / typo-tolerant search** — wrong tool at this scale; it belongs in a
  real index (covered above).
- **Product detail pages** — the task is search and filtering, so a detail route
  would be scope creep.
- **`productType` as a filter** — it's blank on ~88% of rows in this export, so the
  facet would be mostly empty and misleading. Vendor and price are the filters that
  actually split the data up.
- **Component / E2E tests** — I spent the test budget where the logic and risk are:
  the query engine and input validation (25 unit tests). The rendering is thin and
  is better covered by Playwright later.
- **Infinite scroll** — numbered pagination is clearer about how many results there
  are and maps onto the API contract more directly.

---

## Scaling: what breaks at 500,000 products

The current approach loads and scans the whole catalogue in memory. That's right
for ~5k products and wrong for 500k:

1. Parsing a ~100× larger CSV into JS objects on first request blows up memory and
   first-request latency.
2. `queryProducts` is O(n) per request. At 500k rows with substring matching across
   three fields, tail latencies get bad under any real concurrency.
3. Offset pagination degrades — deep pages still sort the whole match set.

How I'd evolve it (the `getCatalog()` / `queryProducts()` seam is there for exactly
this):

- Move the data into a store with real indexes. Postgres for the structured
  filters, or a search engine (OpenSearch / Typesense / Meilisearch) for full-text
  relevance, faceting, and typo tolerance. The pure query module gets replaced by an
  index query; the API contract stays the same.
- Switch to cursor-based pagination (keyset on a stable sort key) so deep pages stop
  re-scanning, and put a hard ceiling on `pageSize`.
- Precompute facet counts in the index instead of recomputing them per request.
- Ingest through a pipeline (the Airbyte sync this CSV came from) rather than a file
  read.

## Caching: when, and which layer

- **Data layer (today):** the parsed catalogue is an in-process memo, which is the
  cheapest and highest-hit cache, and it's valid because the data is static per
  process.
- **HTTP / CDN:** responses send `Cache-Control: s-maxage=300,
  stale-while-revalidate=600`. Results are very cacheable keyed by the full query
  string, so a shared CDN can serve repeat queries without hitting the origin and
  revalidate in the background. This is where I'd cache first in production, since it
  soaks up the popular, repeated queries.
- **Client:** `useProducts` keeps the last response to avoid blank states. A
  query-keyed cache (SWR / React Query) would add dedup and instant back-button
  loads; I kept a hand-written hook here so there's nothing I can't explain.
- **What I wouldn't cache naively:** rapidly-changing inventory. At scale, stock
  moves faster than catalogue text, so I'd split a cacheable catalogue layer from a
  fresher availability lookup.

## If the source were Shopify's GraphQL Storefront API (Healf's real setup)

This is the more interesting version of the problem. The CSV is a frozen snapshot;
Shopify is a live, paginated GraphQL source with its own limits.

- Keep the same `/api/products` contract. It becomes a backend-for-frontend that
  translates the params into a Storefront `products(query:, first:, after:)` query.
  The frontend doesn't change at all, which is the payoff for designing the contract
  carefully up front.
- Pagination has to become cursor-based, since Shopify returns
  `pageInfo { hasNextPage, endCursor }`. The response envelope already isolates the
  pagination shape, so I'd expose a cursor instead of a page number.
- Push search and filtering down into the Shopify query rather than fetching and
  filtering locally, otherwise the 500k problem comes straight back against a remote
  API with rate limits.
- Caching moves to the BFF. Shopify has cost-based rate limits, so I'd cache hot
  queries (CDN plus a short-TTL server cache) and never proxy raw client calls
  through to Shopify. The BFF also lets me trim the GraphQL response down to the
  `Product` fields the client actually uses.
- Add the production basics around it: timeouts, retries with backoff, and the typed
  error envelope (already here) so a Shopify hiccup degrades instead of 500-ing the
  page.

---

## One thing I'd do differently with more time

I'd replace the per-request linear scan with an in-memory inverted index
(token → product ids) built once at load. It's a contained change behind the
existing `queryProducts` seam, it would cut search latency noticeably, and it's the
natural step toward the external search index above — a way to prove out the
relevance model on real-scale data before committing to OpenSearch/Typesense.

## Project structure

Each multi-file folder has an `index.ts` barrel, and cross-folder imports go
through it (`@/lib/data`, `@/hooks`, `@/components/states`, and so on). Imports
within a folder stay direct (e.g. `SearchExperience` imports `./SearchBar`), so a
folder never imports its own barrel and there are no circular dependencies.

```
data/products.csv               Provided Shopify export (data source)
src/
  app/
    page.tsx                     Server shell, renders the client container
    api/products/route.ts        The one API endpoint (thin adapter)
  lib/
    data/                        Parse + normalise + memoise (data layer)
      {types,normalize,loader}.ts
      index.ts                   barrel
    search/                      Pure query engine + URL/state mapping
      {query,url}.ts
      index.ts                   barrel
    api/                         zod validation + public response types
      {schema,contract}.ts
      index.ts                   barrel
    format.ts                    Currency formatting
  components/
    search/                      SearchExperience, SearchBar, FilterPanel,
                                 ResultsGrid, ProductCard, Pagination (+ index.ts)
    states/                      ResultsSkeleton, EmptyState, ErrorState (+ index.ts)
    index.ts                     barrel (re-exports search + states)
  hooks/                         useProducts (fetch + abort), useDebounce (+ index.ts)
tests/                           search.test.ts, schema.test.ts (25 tests)
```
