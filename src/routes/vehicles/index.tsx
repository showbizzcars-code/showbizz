import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Reveal } from "@/components/site/motion";
import { SiteShell } from "@/components/site/shell";
import { VehicleCard } from "@/components/site/vehicle-card";
import { DEFAULT_DESCRIPTION } from "@/lib/showbizz/brand";
import { listPublishedVehicles, type Availability, type PublicVehicleCard } from "@/lib/showbizz/content";
import { documentHead, itemListJsonLd, metaDescription } from "@/lib/showbizz/seo";

export const Route = createFileRoute("/vehicles/")({
  loader: () => listPublishedVehicles(),
  head: ({ loaderData }) =>
    documentHead({
      title: "Cars",
      description: metaDescription(
        "Cars listed by Showbizz Cars, with availability entered by the team.",
        DEFAULT_DESCRIPTION,
      ),
      path: "/vehicles",
      jsonLd:
        loaderData && loaderData.vehicles.length > 0
          ? itemListJsonLd(
              "Showbizz Cars",
              loaderData.vehicles.map((vehicle) => ({
                title: vehicle.title,
                path: `/vehicles/${vehicle.slug}`,
              })),
              loaderData.origin,
            )
          : undefined,
    }),
  component: CarsPage,
});

type SortOption = "featured" | "price_asc" | "price_desc" | "year_desc";

function priceValue(vehicle: PublicVehicleCard): number | null {
  if (!vehicle.price?.amount) return null;
  const n = Number(vehicle.price.amount);
  return Number.isFinite(n) ? n : null;
}

function CarsPage() {
  const data = Route.useLoaderData();
  const [query, setQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | Availability>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [transmissionFilter, setTransmissionFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const v of data.vehicles) {
      if (v.category) set.add(v.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data.vehicles]);

  const transmissions = useMemo(() => {
    const set = new Set<string>();
    for (const v of data.vehicles) {
      if (v.transmission) set.add(v.transmission);
    }
    return Array.from(set);
  }, [data.vehicles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.vehicles.filter((vehicle) => {
      if (availabilityFilter !== "all" && vehicle.availability !== availabilityFilter) return false;
      if (categoryFilter !== "all" && vehicle.category !== categoryFilter) return false;
      if (transmissionFilter !== "all" && vehicle.transmission !== transmissionFilter) return false;
      if (!q) return true;
      const haystack = [
        vehicle.title,
        vehicle.manufacturer,
        vehicle.model,
        vehicle.category,
        vehicle.fuel,
        vehicle.summary,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === "featured") return list;

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") {
        const pa = priceValue(a);
        const pb = priceValue(b);
        if (pa == null && pb == null) return 0;
        if (pa == null) return 1;
        if (pb == null) return -1;
        return pa - pb;
      }
      if (sortBy === "price_desc") {
        const pa = priceValue(a);
        const pb = priceValue(b);
        if (pa == null && pb == null) return 0;
        if (pa == null) return 1;
        if (pb == null) return -1;
        return pb - pa;
      }
      if (sortBy === "year_desc") {
        const ya = a.modelYear ?? 0;
        const yb = b.modelYear ?? 0;
        return yb - ya;
      }
      return 0;
    });
  }, [data.vehicles, query, availabilityFilter, categoryFilter, transmissionFilter, sortBy]);

  const hasActiveFilters =
    query.trim() !== "" ||
    availabilityFilter !== "all" ||
    categoryFilter !== "all" ||
    transmissionFilter !== "all" ||
    sortBy !== "featured";

  function resetFilters() {
    setQuery("");
    setAvailabilityFilter("all");
    setCategoryFilter("all");
    setTransmissionFilter("all");
    setSortBy("featured");
  }

  return (
    <SiteShell settings={data.settings}>
      <section className="border-b border-line bg-[#101214]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-7 md:py-16">
          <div className="motion-enter">
            <h1 className="font-display text-4xl text-ink sm:text-5xl">Our cars</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Check the car details and listed prices. Our team updates availability and will confirm it when you enquire.
            </p>
          </div>

          {data.vehicles.length > 0 ? (
            <div className="motion-enter-delay-1 mt-8 rounded-card border border-line bg-surface/80 p-4 sm:p-5">
              <div className="grid gap-4 lg:grid-cols-[1.4fr_auto_auto_auto] lg:items-center">
                <label className="relative block">
                  <span className="sr-only">Search cars</span>
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search cars..."
                    className="h-11 w-full rounded-control border border-line bg-[#101214] pl-10 pr-3.5 text-sm text-ink placeholder:text-muted/60 outline-none transition-colors focus:border-accent"
                  />
                </label>

                <div
                  role="group"
                  aria-label="Filter by availability"
                  className="flex flex-wrap items-center gap-1 rounded-control border border-line bg-[#101214] p-1"
                >
                  {(
                    [
                      ["all", "All"],
                      ["available", "Available"],
                      ["on_request", "On request"],
                    ] as const
                  ).map(([val, label]) => {
                    const selected = availabilityFilter === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAvailabilityFilter(val)}
                        aria-pressed={selected}
                        className={`h-9 whitespace-nowrap rounded-control px-3 text-xs font-medium transition-colors ${
                          selected
                            ? "bg-accent text-accent-fg"
                            : "text-muted hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {categories.length > 1 || transmissions.length > 1 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {categories.length > 1 ? (
                      <select
                        aria-label="Filter by category"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="h-11 rounded-control border border-line bg-[#101214] px-3 text-xs font-medium text-ink outline-none transition-colors focus:border-accent"
                      >
                        <option value="all">All categories</option>
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    {transmissions.length > 1 ? (
                      <select
                        aria-label="Filter by transmission"
                        value={transmissionFilter}
                        onChange={(e) => setTransmissionFilter(e.target.value)}
                        className="h-11 rounded-control border border-line bg-[#101214] px-3 text-xs font-medium text-ink outline-none transition-colors focus:border-accent"
                      >
                        <option value="all">All transmissions</option>
                        {transmissions.map((tr) => (
                          <option key={tr} value={tr}>
                            {tr === "automatic" ? "Automatic" : "Manual"}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={15} className="shrink-0 text-muted" aria-hidden="true" />
                  <select
                    aria-label="Sort cars"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-11 flex-1 rounded-control border border-line bg-[#101214] px-3 text-xs font-medium text-ink outline-none transition-colors focus:border-accent lg:flex-none"
                  >
                    <option value="featured">Featured</option>
                    <option value="price_asc">Daily rate: low to high</option>
                    <option value="price_desc">Daily rate: high to low</option>
                    <option value="year_desc">Newest year</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3 text-xs text-muted">
                <p className="tabular-nums">
                  {filtered.length} of {data.vehicles.length} {data.vehicles.length === 1 ? "car" : "cars"}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-medium text-accent transition hover:text-white"
                  >
                    <X size={13} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-7 md:py-16">
        {data.vehicles.length === 0 ? (
          <div className="rounded-card border border-line bg-surface/50 p-8">
            <p className="text-muted">No cars are listed yet. Please check again soon.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-card border border-line bg-surface/50 p-8 text-center">
            <p className="text-muted">No cars match the selected filters.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex h-10 items-center rounded-control border border-line bg-[#101214] px-4 text-xs font-medium text-ink transition hover:border-accent"
            >
              Reset
            </button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((vehicle, index) => (
              <Reveal key={vehicle.slug} delayMs={Math.min(index * 55, 240)}>
                <VehicleCard vehicle={vehicle} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </SiteShell>
  );
}
