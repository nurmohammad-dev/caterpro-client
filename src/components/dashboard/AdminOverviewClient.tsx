"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Clock,
  FolderKanban,
  Package,
  RefreshCw,
  Star,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiAuthFetch, apiFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TApiResponse,
  TBooking,
  TBookingStatus,
  TCategory,
  TPackage,
  TPayment,
  TPaymentSummary,
  TReview,
} from "@/types";

const STATUS_ORDER: TBookingStatus[] = [
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

const STATUS_BAR_COLORS: Record<TBookingStatus, string> = {
  Pending: "bg-amber-500",
  Confirmed: "bg-blue-500",
  Preparation: "bg-indigo-500",
  "In Progress": "bg-violet-500",
  Completed: "bg-emerald-500",
  Rejected: "bg-red-500",
  Cancelled: "bg-muted-foreground",
};

export function AdminOverviewClient() {
  const [bookings, setBookings] = useState<TBooking[]>([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);

  const [packages, setPackages] = useState<TPackage[]>([]);
  const [packagesTotal, setPackagesTotal] = useState(0);

  const [paymentSummary, setPaymentSummary] = useState<TPaymentSummary>({
    totalTransactions: 0,
    paidTransactions: 0,
    totalPaidAmount: 0,
  });

  const [categories, setCategories] = useState<TCategory[]>([]);

  const [reviews, setReviews] = useState<TReview[]>([]);
  const [reviewsTotal, setReviewsTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [warnings, setWarnings] = useState<string[]>([]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setWarnings([]);

    const [bookingsRes, packagesRes, paymentsRes, categoriesRes, reviewsRes] =
      await Promise.allSettled([
        apiAuthFetch<TApiListResponse<TBooking>>("/bookings?limit=50"),
        apiAuthFetch<TApiListResponse<TPackage>>(
          "/packages?includeUnavailable=true&limit=50"
        ),
        apiAuthFetch<TApiListResponse<TPayment, TPaymentSummary>>(
          "/payments?limit=50"
        ),
        apiFetch<TApiResponse<TCategory[]>>("/categories"),
        apiFetch<TApiListResponse<TReview>>("/reviews?sort=latest&limit=50"),
      ]);

    const nextWarnings: string[] = [];

    if (bookingsRes.status === "fulfilled") {
      const list = Array.isArray(bookingsRes.value.data)
        ? bookingsRes.value.data
        : [];
      setBookings(list);
      setBookingsTotal(bookingsRes.value.meta?.total ?? list.length);
    } else {
      nextWarnings.push("Bookings data could not be loaded.");
    }

    if (packagesRes.status === "fulfilled") {
      const list = Array.isArray(packagesRes.value.data)
        ? packagesRes.value.data
        : [];
      setPackages(list);
      setPackagesTotal(packagesRes.value.meta?.total ?? list.length);
    } else {
      nextWarnings.push("Packages data could not be loaded.");
    }

    if (paymentsRes.status === "fulfilled") {
      setPaymentSummary(
        paymentsRes.value.summary ?? {
          totalTransactions: 0,
          paidTransactions: 0,
          totalPaidAmount: 0,
        }
      );
    } else {
      nextWarnings.push("Payment summary could not be loaded.");
    }

    if (categoriesRes.status === "fulfilled") {
      setCategories(
        Array.isArray(categoriesRes.value.data) ? categoriesRes.value.data : []
      );
    } else {
      nextWarnings.push("Categories could not be loaded.");
    }

    if (reviewsRes.status === "fulfilled") {
      const list = Array.isArray(reviewsRes.value.data)
        ? reviewsRes.value.data
        : [];
      setReviews(list);
      setReviewsTotal(reviewsRes.value.meta?.total ?? list.length);
    } else {
      nextWarnings.push("Reviews could not be loaded.");
    }

    setWarnings(nextWarnings);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const metrics = useMemo(() => {
    const pendingBookings = bookings.filter(
      (b) => b.bookingStatus === "Pending"
    ).length;
    const availablePackages = packages.filter((p) => p.isAvailable).length;
    const unavailablePackages = packages.filter((p) => !p.isAvailable).length;

    const statusCounts: Record<TBookingStatus, number> = {
      Pending: 0,
      Confirmed: 0,
      Preparation: 0,
      "In Progress": 0,
      Completed: 0,
      Rejected: 0,
      Cancelled: 0,
    };

    for (const booking of bookings) {
      if (booking.bookingStatus in statusCounts) {
        statusCounts[booking.bookingStatus] += 1;
      }
    }

    const avgRating =
      reviews.length > 0
        ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        : 0;

    return {
      pendingBookings,
      availablePackages,
      unavailablePackages,
      statusCounts,
      avgRating,
    };
  }, [bookings, packages, reviews]);

  const recentBookings = useMemo(() => bookings.slice(0, 6), [bookings]);
  const recentReviews = useMemo(() => reviews.slice(0, 4), [reviews]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor platform revenue, catering packages, categories, and
            customer activity at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadOverview}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
          <Link
            href="/dashboard/admin/categories"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            <FolderKanban className="h-4 w-4" />
            Manage Categories
          </Link>
        </div>
      </div>

      {/* Partial Load Warnings */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          {warnings.map((warning) => (
            <p key={warning} className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{warning}</span>
            </p>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Paid Revenue
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : formatCurrency(paymentSummary.totalPaidAmount)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {paymentSummary.paidTransactions} paid of{" "}
                {paymentSummary.totalTransactions} transactions
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Bookings
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : bookingsTotal}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {metrics.pendingBookings} pending in latest {bookings.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Catering Packages
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : packagesTotal}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {metrics.availablePackages} available &middot;{" "}
                {metrics.unavailablePackages} paused
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <Package className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Categories
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : categories.length}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Event classifications in catalog
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
              <FolderKanban className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Pending Requests
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : metrics.pendingBookings}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Awaiting manager response
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Customer Reviews
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : reviewsTotal}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {reviews.length > 0
                  ? `Avg ${metrics.avgRating.toFixed(1)} / 5 rating`
                  : "No ratings submitted yet"}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <Star className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Overview Grid */}
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-72 animate-pulse rounded-xl border bg-muted/40 lg:col-span-2" />
          <div className="h-72 animate-pulse rounded-xl border bg-muted/40" />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          {/* Recent Bookings Table */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>
                Latest customer orders across all catering managers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentBookings.length === 0 ? (
                <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
                  No bookings recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5">Client</th>
                        <th className="px-4 py-2.5">Package</th>
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {recentBookings.map((booking) => (
                        <tr key={booking._id} className="hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <p className="font-medium">
                              {booking.customerName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {booking.eventType}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {booking.packageSnapshot?.name || "Package"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                            {formatDate(booking.eventDate)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold">
                            {formatCurrency(booking.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <BookingStatusBadge status={booking.bookingStatus} />
                          </td>
                          <td className="px-4 py-3">
                            <PaymentStatusBadge status={booking.paymentStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Booking Status Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Status Breakdown</CardTitle>
              <CardDescription>
                Sample of latest {bookings.length} bookings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {bookings.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No booking data to visualize yet.
                </p>
              ) : (
                STATUS_ORDER.map((status) => {
                  const count = metrics.statusCounts[status];
                  const pct = Math.round((count / bookings.length) * 100);
                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{status}</span>
                        <span className="text-muted-foreground">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            STATUS_BAR_COLORS[status]
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Actions & Recent Reviews */}
      {!loading && (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Jump to common admin tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link
                href="/dashboard/admin/categories"
                className="flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban className="h-4 w-4 text-primary" />
                  Manage Categories
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
              <Link
                href="/packages"
                className="flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <UtensilsCrossed className="h-4 w-4 text-primary" />
                  View Public Catalog
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Latest Customer Reviews</CardTitle>
              <CardDescription>
                Most recent verified event feedback
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentReviews.length === 0 ? (
                <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                  No reviews have been posted yet.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recentReviews.map((review) => (
                    <div
                      key={review._id}
                      className="space-y-2 rounded-lg border bg-muted/20 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold">
                          {review.packageName}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {review.rating}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {review.customerName}
                        </span>
                        <span>{formatDate(review.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
