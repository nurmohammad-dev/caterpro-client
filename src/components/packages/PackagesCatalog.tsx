"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
} from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, buildQueryString } from "@/lib/api";
import type {
  TApiListResponse,
  TApiResponse,
  TCategory,
  TPackage,
  TPaginationMeta,
} from "@/types";

const PAGE_LIMIT = 9;

type TFilterState = {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
  page: number;
};

const readFiltersFromParams = (params: URLSearchParams): TFilterState => {
  const rawPage = Number.parseInt(params.get("page") || "1", 10);
  const sortParam = params.get("sort") || "newest";
  const allowedSorts = ["newest", "price_asc", "price_desc"];

  return {
    search: params.get("search") || "",
    category: params.get("category") || "",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    sort: allowedSorts.includes(sortParam) ? sortParam : "newest",
    page: Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1,
  };
};

export function PackagesCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();

  const [categories, setCategories] = useState<TCategory[]>([]);
  const [packages, setPackages] = useState<TPackage[]>([]);
  const [meta, setMeta] = useState<TPaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSort, setSelectedSort] = useState("newest");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Sync controlled inputs whenever the URL query changes (e.g., clicking footer/category links)
  useEffect(() => {
    const parsed = readFiltersFromParams(new URLSearchParams(paramsString));
    setSearchInput(parsed.search);
    setSelectedCategory(parsed.category);
    setMinPriceInput(parsed.minPrice);
    setMaxPriceInput(parsed.maxPrice);
    setSelectedSort(parsed.sort);
  }, [paramsString]);

  // Load categories for the filter dropdown once
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const res = await apiFetch<TApiResponse<TCategory[]>>("/categories");
        if (active && Array.isArray(res.data)) {
          setCategories(res.data);
        }
      } catch {
        if (active) setCategories([]);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const updateUrlFilters = useCallback(
    (next: Partial<TFilterState>) => {
      const current = readFiltersFromParams(new URLSearchParams(paramsString));
      const merged: TFilterState = {
        ...current,
        ...next,
      };

      const query = buildQueryString({
        search: merged.search.trim() || undefined,
        category: merged.category || undefined,
        minPrice: merged.minPrice.trim() || undefined,
        maxPrice: merged.maxPrice.trim() || undefined,
        sort: merged.sort !== "newest" ? merged.sort : undefined,
        page: merged.page > 1 ? merged.page : undefined,
      });

      router.replace(`${pathname}${query}`, { scroll: false });
    },
    [paramsString, pathname, router]
  );

  // Fetch filtered packages whenever URL params change
  useEffect(() => {
    let active = true;
    const filters = readFiltersFromParams(new URLSearchParams(paramsString));

    const minNum = filters.minPrice !== "" ? Number(filters.minPrice) : null;
    const maxNum = filters.maxPrice !== "" ? Number(filters.maxPrice) : null;

    if (
      (minNum !== null && (!Number.isFinite(minNum) || minNum < 0)) ||
      (maxNum !== null && (!Number.isFinite(maxNum) || maxNum < 0))
    ) {
      setError("Price values must be non-negative numbers.");
      setPackages([]);
      setLoading(false);
      return;
    }

    if (minNum !== null && maxNum !== null && minNum > maxNum) {
      setError("Minimum price cannot be greater than maximum price.");
      setPackages([]);
      setLoading(false);
      return;
    }

    const loadPackages = async () => {
      setLoading(true);
      setError(null);
      try {
        const query = buildQueryString({
          search: filters.search.trim() || undefined,
          category: filters.category || undefined,
          minPrice: filters.minPrice.trim() || undefined,
          maxPrice: filters.maxPrice.trim() || undefined,
          sort: filters.sort,
          page: filters.page,
          limit: PAGE_LIMIT,
        });

        const res = await apiFetch<TApiListResponse<TPackage>>(
          `/packages${query}`
        );

        if (!active) return;
        setPackages(Array.isArray(res.data) ? res.data : []);
        setMeta(
          res.meta ?? {
            page: filters.page,
            limit: PAGE_LIMIT,
            total: Array.isArray(res.data) ? res.data.length : 0,
            totalPages: 1,
          }
        );
      } catch (err) {
        if (!active) return;
        setPackages([]);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load catering packages."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPackages();
    return () => {
      active = false;
    };
  }, [paramsString, reloadTick]);

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateUrlFilters({
      search: searchInput,
      category: selectedCategory,
      minPrice: minPriceInput,
      maxPrice: maxPriceInput,
      sort: selectedSort,
      page: 1,
    });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSelectedCategory("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSelectedSort("newest");
    router.replace(pathname, { scroll: false });
  };

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      selectedCategory ||
      minPriceInput.trim() ||
      maxPriceInput.trim() ||
      selectedSort !== "newest"
  );

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleApplyFilters} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Search &amp; Filter Packages
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {/* Search by name */}
              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="pkg-search">Package Name</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="pkg-search"
                    type="text"
                    placeholder="e.g. Royal Wedding, Corporate..."
                    className="pl-9"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                </div>
              </div>

              {/* Category Select */}
              <div className="space-y-1.5">
                <Label htmlFor="pkg-category">Category</Label>
                <select
                  id="pkg-category"
                  value={selectedCategory}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedCategory(value);
                    updateUrlFilters({ category: value, page: 1 });
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort Select */}
              <div className="space-y-1.5">
                <Label htmlFor="pkg-sort">Sort By</Label>
                <select
                  id="pkg-sort"
                  value={selectedSort}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSelectedSort(value);
                    updateUrlFilters({ sort: value, page: 1 });
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>

              {/* Price Bounds */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-min-price">Min ৳</Label>
                  <Input
                    id="pkg-min-price"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={minPriceInput}
                    onChange={(e) => setMinPriceInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-max-price">Max ৳</Label>
                  <Input
                    id="pkg-max-price"
                    type="number"
                    min={0}
                    placeholder="5000"
                    value={maxPriceInput}
                    onChange={(e) => setMaxPriceInput(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <p className="text-xs text-muted-foreground sm:text-sm">
                {loading
                  ? "Loading packages..."
                  : `Showing ${packages.length} of ${meta.total} package${meta.total === 1 ? "" : "s"}`}
              </p>

              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                )}
                <Button type="submit" size="sm">
                  Apply Filters
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadTick((prev) => prev + 1)}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Package Grid */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[380px] animate-pulse rounded-xl border bg-muted/40"
            />
          ))}
        </div>
      ) : !error && packages.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
          <UtensilsCrossed className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <h3 className="text-lg font-semibold">No packages found</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Try adjusting your search keywords, selected category, or price
            range to discover available menus.
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={handleResetFilters}
            >
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg._id} pkg={pkg} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => updateUrlFilters({ page: meta.page - 1 })}
            className="gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <span className="text-sm text-muted-foreground">
            Page <strong className="text-foreground">{meta.page}</strong> of{" "}
            <strong className="text-foreground">{meta.totalPages}</strong>
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={meta.page >= meta.totalPages}
            onClick={() => updateUrlFilters({ page: meta.page + 1 })}
            className="gap-1"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}