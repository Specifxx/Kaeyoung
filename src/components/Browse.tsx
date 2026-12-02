"use client";
// Filter and sort bar for a product list (category, brand and search pages).
// The page's own server-rendered list (children) is what Google and a first
// visit see; once the shopper touches a control, the list is redrawn here
// from the static /search-index.json (lib/browse.ts). No request reaches a
// function, and nothing is written to the URL of a static page.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CATEGORIES } from "@/site";
import { FACETS } from "@/content/facets";
import { applyFilters, facetValues, imageUrl, loadImages, loadIndex, NO_FILTERS, SORTS, type Filters, type IndexRow, type SortKey } from "@/lib/browse";
import { money } from "@/lib/format";
import { useRegion } from "./RegionPicker";
import { Stars } from "./reviews/Stars";

const STEP = 48;

/** `cat`: a category key; `brand`: a brand page slug (both fix the scope). */
export function Browse({ cat = "", brand = "", search = false, children }: { cat?: string; brand?: string; search?: boolean; children?: ReactNode }) {
  const region = useRegion();
  const [rows, setRows] = useState<IndexRow[] | null>(null);
  const [imgs, setImgs] = useState<string[] | null>(null);
  const [f, setF] = useState<Filters>({ ...NO_FILTERS, cat });
  const [touched, setTouched] = useState(search);
  const [shown, setShown] = useState(STEP);
  // BUG-04: on a phone the filters filled the whole first screen and no result was visible. They sit behind a "Filters" button
  // there; on a wider screen they stay out, as before.
  const [showFilters, setShowFilters] = useState(false);
  const activeFilters =
    (f.cat ? 1 : 0) + (f.brand ? 1 : 0) + Object.values(f.facets).filter(Boolean).length + (f.minStars > 0 ? 1 : 0) + (f.inStock ? 1 : 0) + (f.maxPrice > 0 ? 1 : 0);

  const need = () => {
    if (!rows) loadIndex().then((r) => {
      setRows(r);
      loadImages().then(setImgs);
    });
  };
  // The search page starts from ?q= (read in the browser; the page is static).
  useEffect(() => {
    if (!search) return;
    const q = new URLSearchParams(window.location.search).get("q") ?? "";
    setF((x) => ({ ...x, q }));
    need();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const set = (patch: Partial<Filters>) => {
    setF((x) => ({ ...x, ...patch }));
    setTouched(true);
    setShown(STEP);
    need();
  };

  const scope = useMemo(() => (rows ?? []).filter((r) => (!cat || r[2] === cat) && (!brand || r[6] === brand)), [rows, cat, brand]);
  const brands = useMemo(() => {
    const c = new Map<string, number>();
    for (const r of scope) if (r[5]) c.set(r[5], (c.get(r[5]) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [scope]);
  // Each niche facet's options, with how many products in this scope carry them (most first, or the facet's own order).
  const facetOptions = useMemo(
    () =>
      FACETS.map((facet) => {
        const c = new Map<string, number>();
        // A facet with a fixed list (sizes, concentrations) shows it before the index has loaded, so the control is never empty.
        if (!rows) for (const v of facet.values ?? []) c.set(v, 0);
        for (const r of scope) for (const v of facetValues(facet, r)) c.set(v, (c.get(v) ?? 0) + 1);
        const order = facet.order;
        const list = [...c.entries()].sort((a, b) => (order ? order.indexOf(a[0]) - order.indexOf(b[0]) : 0) || b[1] - a[1] || a[0].localeCompare(b[0]));
        return { facet, list: list.slice(0, facet.max ?? 40) };
      }).filter((x) => x.list.length > 1),
    [scope, rows],
  );
  const result = useMemo(() => (rows ? applyFilters(scope, f, region) : []), [rows, scope, f, region]);
  const pos = useMemo(() => new Map(rows?.map((r, i) => [r[0], i]) ?? []), [rows]);
  const rated = useMemo(() => scope.some((r) => r[8] > 0), [scope]);

  // One control height (40px, a full tap target) and one shape; on a phone the controls sit in an even two-column grid.
  const sel = "h-10 w-full min-w-0 rounded-full border border-line bg-card px-3.5 text-sm text-ink transition-colors hover:border-soft focus:border-accent focus:outline-none disabled:opacity-60 sm:w-auto";
  const clear = () => {
    setF({ ...NO_FILTERS, cat });
    setTouched(search);
  };
  return (
    <div>
      <div className="mb-5 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Filter and sort">
        <input
          value={f.q}
          onChange={(e) => set({ q: e.target.value })}
          onFocus={need}
          placeholder={search ? "Search K-beauty…" : "Filter by name…"}
          aria-label="Filter by name"
          className={`${sel} col-span-2 h-11 px-4 text-[15px] sm:flex-1 sm:basis-48`}
          autoFocus={search}
        />
        <select value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })} aria-label="Sort" className={sel}>
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="inline-flex h-10 items-center justify-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:border-soft sm:hidden"
        >
          Filters{activeFilters ? ` (${activeFilters})` : ""}
        </button>
        <div className={showFilters ? "contents" : "hidden sm:contents"}>
        {!cat && (
          <select value={f.cat} onChange={(e) => set({ cat: e.target.value })} onFocus={need} aria-label="Product type" className={sel}>
            <option value="">Every type</option>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>{c.name}</option>
            ))}
          </select>
        )}
        {!brand && (
          <select value={f.brand} onChange={(e) => set({ brand: e.target.value })} onFocus={need} aria-label="Brand" className={`${sel} sm:max-w-[12rem]`}>
            <option value="">Every brand</option>
            {brands.map(([b, n]) => (
              <option key={b} value={b}>{b} ({n})</option>
            ))}
          </select>
        )}
        {facetOptions.map(({ facet, list }) => (
          <select key={facet.key} value={f.facets[facet.key] ?? ""} onChange={(e) => set({ facets: { ...f.facets, [facet.key]: e.target.value } })} onFocus={need} aria-label={facet.label} className={`${sel} sm:max-w-[12rem]`}>
            <option value="">{facet.any}</option>
            {list.map(([v, n]) => (
              <option key={v} value={v}>{n ? `${v} (${n})` : v}</option>
            ))}
          </select>
        ))}
        <select value={f.minStars} onChange={(e) => set({ minStars: Number(e.target.value) })} aria-label="Rating" className={sel} disabled={!!rows && !rated}>
          <option value={0}>Any rating</option>
          <option value={4}>4★ and up</option>
          <option value={3}>3★ and up</option>
        </select>
        <label className={`${sel} flex cursor-pointer items-center gap-2 whitespace-nowrap`}>
          <input type="checkbox" checked={f.inStock} onChange={(e) => set({ inStock: e.target.checked })} className="accent-[rgb(var(--accent))]" />
          In stock near me
        </label>
        </div>
        {touched && (
          <button type="button" onClick={clear} className="h-10 rounded-full px-3 text-left text-sm font-semibold text-accent-deep hover:underline sm:text-center">
            Clear
          </button>
        )}
      </div>

      {/* The search page holds its results' room from the first paint, so the footer does not jump when they arrive. */}
      <div className={search ? "min-h-[70vh]" : undefined}>
      {!touched ? (
        children
      ) : !rows ? (
        <p className="card p-6 text-center text-soft">Loading products…</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-soft" aria-live="polite">
            {result.length.toLocaleString("en-US")} product{result.length === 1 ? "" : "s"}
            {f.q.trim() ? ` matching “${f.q.trim()}”` : ""}
          </p>
          {result.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {result.slice(0, shown).map((r) => (
                <RowTile key={r[0]} r={r} img={imageUrl(imgs?.[pos.get(r[0]) ?? -1], 400)} />
              ))}
            </div>
          ) : (
            <div className="card px-5 py-8 text-center">
              <p className="font-semibold text-ink">{f.q.trim() ? `Nothing matches “${f.q.trim()}” here.` : "Nothing matches these filters."}</p>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-soft">Check the spelling, try a brand or a product type, or start again with fewer filters.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={clear} className="btn-pop btn-buy">Clear filters</button>
                {!brand && brands.slice(0, 5).map(([b]) => (
                  <button key={b} type="button" onClick={() => set({ q: "", brand: b, facets: {}, minStars: 0, inStock: false, maxPrice: 0 })} className="h-10 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-soft">
                    {b}
                  </button>
                ))}
                <a href="/popular" className="inline-flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:border-soft">Popular now</a>
              </div>
            </div>
          )}
          {result.length > shown && (
            <div className="mt-8 text-center">
              <button type="button" onClick={() => setShown((s) => s + STEP)} className="rounded-full border border-line bg-card px-6 py-2 text-sm font-semibold hover:border-soft">
                Show more ({(result.length - shown).toLocaleString("en-US")} left)
              </button>
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
}

/** ProductTile's look, from an index row. */
function RowTile({ r, img }: { r: IndexRow; img: string | null }) {
  const region = useRegion();
  const p = r[4][region];
  const short = r[5] && r[1].startsWith(r[5]) ? r[1].slice(r[5].length).trim() : r[1];
  return (
    <a href={`/product/${r[0]}`} data-qv={r[0]} data-qv-name={r[1]} data-qv-brand={r[5] || undefined} data-qv-img={img || undefined} className="card tile-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-square plate">
        {img ? (
          <img src={img} alt={r[1]} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-contain p-4 text-transparent transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="grid h-full place-items-center text-xs font-medium text-soft">{r[5] || "K-beauty"}</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-line p-3">
        {r[5] && <p className="eyebrow truncate">{r[5]}</p>}
        <h3 className="line-clamp-2 text-[13.5px] font-medium leading-snug text-ink">{short}</h3>
        {r[8] > 0 && (
          <p className="flex items-center gap-1 text-xs text-soft">
            <Stars value={r[7] / 10} size={12} /> {r[8]}
          </p>
        )}
        <p className="mt-auto pt-1 text-sm">
          {p != null ? <span className="text-[15px] font-semibold tabular-nums text-accent-deep">{money(p, region)}</span> : <span className="text-xs text-soft">Not in stock in your region</span>}
        </p>
      </div>
    </a>
  );
}
