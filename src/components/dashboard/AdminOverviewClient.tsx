"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  FolderKanban,
  Package,
  RefreshCw,
  Star,
  UserCheck,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import {
  CategoryBarChart,
  MonthlyRevenueChart,
  StatusDonutChart,
  type TCategoryBreakdownItem,
  type TMonthlyRevenuePoint,
  type TStatusBreakdownItem,
} from "@/components/dashboard/AnalyticsCharts";
import type { TAdminUser, TUserSummary } from "@/components/dashboard/AdminUsersClient";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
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
  TReview,
} from "@/types";

type TTopPackageItem = {
  packageId: string;
  packageName: string;
  categoryName: string;
  bookingsCount: number;
  completedCount: number;
  paidRevenue: number;
};

type TAdminAnalyticsData = {
  overview: {
    totalUsers: number;
    totalCategories: number;
    totalPackages: number;
    availablePackages: number;
    featuredPackages: number;
    totalBookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    activeEventBookings: number;
    completedBookings: number;
    rejectedBookings: number;
    cancelledBookings: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    totalGuestsServed: number;
    grossBookedValue: number;
    totalRevenue: number;
    totalTransactions: number;
    paidTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
    refundedTransactions: number;
    totalReviews: number;
    averageRating: number;
  };
  bookingStatusBreakdown: TStatusBreakdownItem[];
  categoryBreakdown: TCategoryBreakdownItem[];
  topPackages: TTopPackageItem[];
  monthlyRevenue: TMonthlyRevenuePoint[];
};

const EMPTY_OVERVIEW: TAdminAnalyticsData["overview"] = {
  totalUsers: 0,
  totalCategories: 0,
  totalPackages: 0,
  availablePackages: 0,
  featuredPackages: 0,
  totalBookings: 0,
  pendingBookings: 0,
  confirmedBookings: 0,
  activeEventBookings: 0,
  completedBookings: 0,
  rejectedBookings: 0,
  cancelledBookings: 0,
  awaitingPaymentCount: 0,
  awaitingPaymentAmount: 0,
  totalGuestsServed: 0,
  grossBookedValue: 0,
  totalRevenue: 0,
  totalTransactions: 0,
  paidTransactions: 0,
  pendingTransactions: 0,
  failedTransactions: 0,
  refundedTransactions: 0,
  totalReviews: 0,
  averageRating: 0,
};

export function AdminOverviewClient() {
  const [months, setMonths] = useState<3 | 6 | 12>(6);

  const [analytics, setAnalytics] = useState<TAdminAnalyticsData>({
    overview: EMPTY_OVERVIEW,
    bookingStatusBreakdown: [],
    categoryBreakdown: [],
    topPackages: [],
    monthlyRevenue: [],
  });
  const [userSummary, setUserSummary] = useState<TUserSummary>({
    totalUsers: 0,
    admins: 0,
    managers: 0,
    customers: 0,
  });
  const [recentBookings, setRecentBookings] = useState<TBooking[]>([]);
  const [recentReviews, setRecentReviews] = useState<TReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [warnings, setWarnings] = useState<string[]>([]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setWarnings([]);

    const [analyticsRes, usersRes, bookingsRes, reviewsRes] =
      await Promise.allSettled([
        apiAuthFetch<TApiResponse<TAdminAnalyticsData>>(
          `/analytics/admin?months=${months}`
        ),
        apiAuthFetch<TApiListResponse<TAdminUser, TUserSummary>>(
          "/users?limit=1"
        ),
        apiAuthFetch<TApiListResponse<TBooking>>("/bookings?limit=6"),
        apiFetch<TApiListResponse<TReview>>("/reviews?sort=latest&limit=4"),
      ]);

    const nextWarnings: string[] = [];

    if (analyticsRes.status === "fulfilled" && analyticsRes.value.data) {
      setAnalytics(analyticsRes.value.data);
    } else {
      nextWarnings.push("Platform analytics could not be loaded.");
    }

    if (usersRes.status === "fulfilled" && usersRes.value.summary) {
      setUserSummary(usersRes.value.summary);
    } else {
      nextWarnings.push("User role summary could not be loaded.");
    }

    if (bookingsRes.status === "fulfilled") {
      setRecentBookings(
        Array.isArray(bookingsRes.value.data) ? bookingsRes.value.data : []
      );
    } else {
      nextWarnings.push("Recent bookings could not be loaded.");
    }

    if (reviewsRes.status === "fulfilled") {
      setRecentReviews(
        Array.isArray(reviewsRes.value.data) ? reviewsRes.value.data : []
      );
    } else {
      nextWarnings.push("Recent reviews could not be loaded.");
    }

    setWarnings(nextWarnings);
    setLoading(false);
  }, [months]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const { overview } = analytics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live platform metrics powered by MongoDB aggregation pipelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border bg-background p-0.5">
            {([3, 6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonths(m)}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  months === m
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m}M
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
          <Link
            href="/dashboard/admin/managers"
            className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
          >
            <UserCheck className="h-4 w-4" />
            Managers
          </Link>
        </div>
      </div>

      {/* Warnings */}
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Revenue Received
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : formatCurrency(overview.totalRevenue)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.paidTransactions} paid of {overview.totalTransactions}{" "}
                txns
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
                Registered Customers
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : userSummary.customers}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {userSummary.totalUsers || overview.totalUsers} total accounts
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Catering Managers
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : userSummary.managers}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.totalPackages} packages ({overview.availablePackages}{" "}
                live)
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600">
              <UserCheck className="h-5 w-5" />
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
                {loading ? "—" : overview.totalBookings}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.pendingBookings} pending &middot;{" "}
                {overview.activeEventBookings} active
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
                Completed Events
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : overview.completedBookings}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.totalGuestsServed.toLocaleString("en-US")} guests
                served
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Awaiting Payment
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : overview.awaitingPaymentCount}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatCurrency(overview.awaitingPaymentAmount)} due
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
                Catering Packages
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : overview.totalPackages}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.totalCategories} categories &middot;{" "}
                {overview.featuredPackages} featured
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600">
              <Package className="h-5 w-5" />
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
                {loading ? "—" : overview.totalReviews}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {overview.totalReviews > 0
                  ? `Avg ${overview.averageRating.toFixed(1)} / 5 rating`
                  : "No ratings submitted yet"}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <Star className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Paid Revenue</CardTitle>
            <CardDescription>
              Verified Stripe revenue over the last {months} months
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-[260px] animate-pulse rounded-lg bg-muted/40" />
            ) : (
              <MonthlyRevenueChart data={analytics.monthlyRevenue} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Booking Status Distribution</CardTitle>
            <CardDescription>
              All-time platform breakdown ({overview.totalBookings} bookings)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-[260px] animate-pulse rounded-lg bg-muted/40" />
            ) : (
              <StatusDonutChart data={analytics.bookingStatusBreakdown} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Demand & Top Popular Packages */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Bookings by Category</CardTitle>
            <CardDescription>
              Top event categories ranked by booking volume
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-[260px] animate-pulse rounded-lg bg-muted/40" />
            ) : (
              <CategoryBarChart data={analytics.categoryBreakdown} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Most Popular Packages</CardTitle>
            <CardDescription>
              Top 5 catering packages by bookings and paid revenue
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-[260px] animate-pulse rounded-lg bg-muted/40" />
            ) : analytics.topPackages.length === 0 ? (
              <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                No popular packages recorded yet.
              </div>
            ) : (
              <div className="divide-y rounded-lg border">
                {analytics.topPackages.map((pkg, idx) => (
                  <div
                    key={pkg.packageId}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {pkg.packageName}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <Badge
                            variant="secondary"
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {pkg.categoryName}
                          </Badge>
                          <span>{pkg.bookingsCount} bookings</span>
                          <span>&middot; {pkg.completedCount} done</span>
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold">
                      {formatCurrency(pkg.paidRevenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Bookings & Quick Actions */}
      {!loading && (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>
                Latest orders across all catering managers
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
                            <p className="font-medium">{booking.customerName}</p>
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

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Jump to admin controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link
                href="/dashboard/admin/managers"
                className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-primary" />
                  Manage Managers
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
              <Link
                href="/dashboard/admin/customers"
                className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-primary" />
                  Manage Customers
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
              <Link
                href="/dashboard/admin/categories"
                className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban className="h-4 w-4 text-primary" />
                  Manage Categories
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
              <Link
                href="/dashboard/admin/packages"
                className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-primary" />
                  Manage Packages
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
              <Link
                href="/packages"
                className="flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted/50"
              >
                <span className="flex items-center gap-2.5">
                  <UtensilsCrossed className="h-4 w-4 text-primary" />
                  View Public Catalog
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Latest Customer Reviews */}
      {!loading && recentReviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Customer Reviews</CardTitle>
            <CardDescription>Most recent verified feedback</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          </CardContent>
        </Card>
      )}
    </div>
  );
}