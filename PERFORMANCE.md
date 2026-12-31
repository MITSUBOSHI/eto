# Search memory investigation

The reported iPhone page-process crash has not been reproduced on the actual
device. Chromium's JavaScript heap does not measure total iOS process memory,
image decode memory, or GPU allocations. Do not treat the numbers below as
proof that the crash has been resolved.

## Reproduce the measurement

Serve `docs` on localhost:8765 as described in README, then run:

```sh
node bin/measure-memory.mjs
```

Optional environment variables: `CHROMIUM_PATH` and `BASE_URL`.
The probe uses a 390×844 viewport at device scale factor 3, searches years
1–3000, forces garbage collection, then repeats the search 100 times and
measures again. Use the same browser and conditions for comparisons.

## Results

Baseline: f39aa7d; Chromium, one initial search / after 100 more searches.

| Metric | Before | After pagination |
| --- | --- | --- |
| DOM nodes | 1309 / 1309 | 412 / 412 |
| Event listeners | 304 / 304 | 55 / 55 |
| Result buttons | 250 / 250 | 24 / 24 |
| Document height, CSS px | 10629 / 10629 | 2124 / 2124 |
| JS used heap, bytes | 2274508 / 2293372 | 2254172 / 2274672 |

There is no evidence here of unbounded JS heap growth; the small heap difference
is not claimed as a meaningful improvement. Pagination bounds DOM size and
layout height, and a single delegated click handler replaces per-result
listeners. Changed conditions discard stale results. All 250 years remain
reachable and are checked in browser tests, including the final page and
navigation back to year details.

The old 35 MB WASM asset is removed from the publishing directory so cached
older scripts cannot fetch it from the updated site. Previously downloaded
browser/CDN caches may outlive this deployment. The optional WASM build writes
only to `tmp/`. HTML references versioned CSS and JavaScript for this update.

The background image and search calculation were left unchanged: this probe
did not demonstrate that either caused memory growth.

## Modal swipe responsiveness

The original modal used a fixed 220 ms transition and ignored input during it.
Transitions now last 70–150 ms depending on remaining distance. A new input
finishes the pending transition immediately rather than dropping the input.
Tests verify that 10 immediate next-year actions advance 10 years, and that
a short fast flick advances while a short held drag returns to its origin.

Three card elements are reused for the lifetime of the open modal (node identity
is checked in the browser test). The background result is updated once on close,
rather than on each year change. The gesture width is read at pointer-down
instead of on every move. These are reductions in work and configured latency;
they are not measurements of iPhone frame rate or total process memory.
