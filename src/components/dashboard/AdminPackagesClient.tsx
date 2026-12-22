"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ApiError, apiAuthFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TApiResponse,
  TPackage,
  TPaginationMeta,
} from "@/types";

type TAvailabilityFilter = "ALL" | "AVAILABLE" | "UNAVAILABLE";
type TFeaturedFilter = "ALL" | "FEATURED" | "STANDARD";

type TBusyState = {
  id: string;
  action: "availability" | "featured" | "delete";
} | null;

const PAGE_LIMIT = 50;

export function AdminPackagesClient() {
  const [packages, setPackages] = useState<TPackage[]>([]);
  const [meta, setMeta] = useState<TPaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<TAvailabilityFilter>("ALL");
  const [featuredFilter, setFeaturedFilter] = useState<TFeaturedFilter>("ALL");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [busyState, setBusyState] = useState<TBusyState>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadPackages = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    setConfirmDeleteId(null);

    try {
      const res = await apiAuthFetch<TApiListResponse<TPackage>>(
        `/packages?includeUnavailable=true&page=${targetPage}&limit=${PAGE_LIMIT}`
      );
      const list = Array.isArray(res.data) ? res.data : [];
      setPackages(list);
      setMeta(
        res.meta ?? {
          page: targetPage,
          limit: PAGE_LIMIT,
          total: list.length,
          totalPages: list.length > 0 ? 1 : 0,
        }
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load catering packages."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages(page);
  }, [loadPackages, page]);

  const stats = useMemo(() => {
    const available = packages.filter((p) => p.isAvailable).length;
    const unavailable = packages.filter((p) => !p.isAvailable).length;
    const featured = packages.filter((p) => p.isFeatured).length;
    return {
      total: meta.total || packages.length,
      available,
      unavailable,
      featured,
    };
  }, [meta.total, packages]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (availabilityFilter === "AVAILABLE" && !pkg.isAvailable) {
        return false;
      }
      if (availabilityFilter === "UNAVAILABLE" && pkg.isAvailable) {
        return false;
      }
      if (featuredFilter === "FEATURED" && !pkg.isFeatured) {
        return false;
      }
      if (featuredFilter === "STANDARD" && pkg.isFeatured) {
        return false;
      }
      if (!q) return true;
      return (
        pkg.name.toLowerCase().includes(q) ||
        (pkg.categoryName || "").toLowerCase().includes(q) ||
        (pkg.businessName || "").toLowerCase().includes(q)
      );
    });
  }, [packages, searchQuery, availabilityFilter, featuredFilter]);

  const handleToggleAvailability = async (pkg: TPackage) => {
    setBusyState({ id: pkg._id, action: "availability" });
    setError(null);
    setNotice(null);

    try {
      const nextAvailable = !pkg.isAvailable;
      const res = await apiAuthFetch<TApiResponse<TPackage>>(
        `/packages/${encodeURIComponent(pkg._id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isAvailable: nextAvailable }),
        }
      );

      setPackages((prev) =>
        prev.map((item) => (item._id === pkg._id ? res.data : item))
      );
      setNotice(
        `"${pkg.name}" is now marked ${nextAvailable ? "Available" : "Unavailable"}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update package availability."
      );
    } finally {
      setBusyState(null);
    }
  };

  const handleToggleFeatured = async (pkg: TPackage) => {
    setBusyState({ id: pkg._id, action: "featured" });
    setError(null);
    setNotice(null);

    try {
      const nextFeatured = !pkg.isFeatured;
      const res = await apiAuthFetch<TApiResponse<TPackage>>(
        `/packages/${encodeURIComponent(pkg._id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isFeatured: nextFeatured }),
        }
      );

      setPackages((prev) =>
        prev.map((item) => (item._id === pkg._id ? res.data : item))
      );
      setNotice(
        nextFeatured
          ? `"${pkg.name}" is now featured on the homepage.`
          : `"${pkg.name}" was removed from featured packages.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update featured status."
      );
    } finally {
      setBusyState(null);
    }
  };

  const handleDeletePackage = async (pkg: TPackage) => {
    setBusyState({ id: pkg._id, action: "delete" });
    setError(null);
    setNotice(null);

    try {
      await apiAuthFetch(`/packages/${encodeURIComponent(pkg._id)}`, {
        method: "DELETE",
      });

      setPackages((prev) => prev.filter((item) => item._id !== pkg._id));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      setConfirmDeleteId(null);
      setNotice(`"${pkg.name}" has been deleted.`);
    } catch (err) {
      setConfirmDeleteId(null);
      if (err instanceof ApiError && err.status === 409) {
        setError(
          err.message ||
            "This package is linked to existing bookings. Pause it instead."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Could not delete this package."
        );
      }
    } finally {
      setBusyState(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manage Packages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Moderate catering listings across all managers, feature top menus,
            and manage visibility.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => loadPackages(page)}
          disabled={loading}
          className="w-fit gap-1.5"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Packages
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Available
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.available}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Eye className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Paused
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.unavailable}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <EyeOff className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Featured
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.featured}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <Star className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feedback Alerts */}
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by package name, category, or business..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <select
          value={availabilityFilter}
          onChange={(e) =>
            setAvailabilityFilter(e.target.value as TAvailabilityFilter)
          }
          aria-label="Filter packages by availability"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-44"
        >
          <option value="ALL">All Visibility</option>
          <option value="AVAILABLE">Available Only</option>
          <option value="UNAVAILABLE">Paused Only</option>
        </select>

        <select
          value={featuredFilter}
          onChange={(e) => setFeaturedFilter(e.target.value as TFeaturedFilter)}
          aria-label="Filter packages by featured status"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-44"
        >
          <option value="ALL">All Highlights</option>
          <option value="FEATURED">Featured Only</option>
          <option value="STANDARD">Standard Only</option>
        </select>
      </div>

      {/* Packages List */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border bg-muted/40"
            />
          ))}
        </div>
      ) : filteredPackages.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center">
          <UtensilsCrossed className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm font-semibold">
            {packages.length === 0
              ? "No catering packages found"
              : "No packages match your filters"}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {packages.length === 0
              ? "Packages created by catering managers will appear here for moderation."
              : "Try clearing the search query or switching your filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPackages.map((pkg) => {
            const hasImage = Boolean(pkg.image && !failedImages[pkg._id]);
            const isRowBusy = busyState?.id === pkg._id;
            const isTogglingAvailability =
              isRowBusy && busyState?.action === "availability";
            const isTogglingFeatured =
              isRowBusy && busyState?.action === "featured";
            const isDeleting = isRowBusy && busyState?.action === "delete";
            const isConfirmingDelete = confirmDeleteId === pkg._id;

            return (
              <Card key={pkg._id}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Thumbnail */}
                    <div className="relative h-32 w-full shrink-0 overflow-hidden rounded-lg border bg-muted sm:h-28 sm:w-40">
                      {hasImage ? (
                        <img
                          src={pkg.image}
                          alt={pkg.name}
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [pkg._id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-muted">
                          <UtensilsCrossed className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-base font-semibold">
                              {pkg.name}
                            </h2>
                            {pkg.categoryName && (
                              <Badge variant="secondary" className="text-xs">
                                {pkg.categoryName}
                              </Badge>
                            )}
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs font-medium",
                                pkg.isAvailable
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              )}
                            >
                              {pkg.isAvailable ? "Available" : "Paused"}
                            </Badge>
                            {pkg.isFeatured && (
                              <Badge className="gap-1 text-xs">
                                <Star className="h-3 w-3 fill-current" />
                                Featured
                              </Badge>
                            )}
                          </div>

                          <p className="line-clamp-1 text-xs text-muted-foreground">
                            {pkg.businessName
                              ? `${pkg.businessName} · ${pkg.description}`
                              : pkg.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              Min {pkg.minGuests} guests
                            </span>
                            <span>
                              {Array.isArray(pkg.menuItems)
                                ? pkg.menuItems.length
                                : 0}{" "}
                              menu items
                            </span>
                            <span>Updated {formatDate(pkg.updatedAt)}</span>
                          </div>
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <p className="text-lg font-bold text-primary">
                            {formatCurrency(pkg.pricePerPerson)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            per person
                          </p>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                        <Link
                          href={`/packages/${pkg._id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Preview
                          <ExternalLink className="h-3 w-3" />
                        </Link>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant={pkg.isFeatured ? "secondary" : "outline"}
                            size="sm"
                            disabled={isRowBusy}
                            onClick={() => handleToggleFeatured(pkg)}
                            className="gap-1.5"
                          >
                            {isTogglingFeatured ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Star
                                className={cn(
                                  "h-3.5 w-3.5",
                                  pkg.isFeatured &&
                                    "fill-amber-400 text-amber-400"
                                )}
                              />
                            )}
                            {pkg.isFeatured ? "Unfeature" : "Feature"}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isRowBusy}
                            onClick={() => handleToggleAvailability(pkg)}
                            className="gap-1.5"
                          >
                            {isTogglingAvailability ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : pkg.isAvailable ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                            {pkg.isAvailable ? "Pause" : "Publish"}
                          </Button>

                          <Link
                            href={`/dashboard/admin/packages/${pkg._id}/edit`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "sm" }),
                              "gap-1.5",
                              isRowBusy && "pointer-events-none opacity-50"
                            )}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isRowBusy}
                                onClick={() => handleDeletePackage(pkg)}
                              >
                                {isDeleting ? (
                                  <>
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Deleting...
                                  </>
                                ) : (
                                  "Confirm Delete"
                                )}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isRowBusy}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isRowBusy}
                              onClick={() => setConfirmDeleteId(pkg._id)}
                              className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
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
            disabled={page >= meta.totalPages}
            onClick={() =>
              setPage((prev) => Math.min(meta.totalPages, prev + 1))
            }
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