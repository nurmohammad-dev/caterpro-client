"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarCheck,
  CreditCard,
  RefreshCw,
  Search,
  Star,
  Wallet,
} from "lucide-react";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiAuthFetch, apiFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TBooking,
  TBookingStatus,
  TPayment,
  TPaymentSummary,
  TReview,
} from "@/types";

type TTab = "bookings" | "payments" | "reviews";

const STATUS_OPTIONS: Array<"ALL" | TBookingStatus> = [
  "ALL",
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

export function AdminOversightClient() {
  const [activeTab, setActiveTab] = useState<TTab>("bookings");

  const [bookings, setBookings] = useState<TBooking[]>([]);
  const [payments, setPayments] = useState<TPayment[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<TPaymentSummary>({
    totalTransactions: 0,
    paidTransactions: 0,
    totalPaidAmount: 0,
  });
  const [reviews, setReviews] = useState<TReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [warnings, setWarnings] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TBookingStatus>(
    "ALL"
  );
  const [ratingFilter, setRatingFilter] = useState<"ALL" | string>("ALL");

  const loadData = useCallback(async () => {
    setLoading(true);
    setWarnings([]);

    const [bookingsRes, paymentsRes, reviewsRes] = await Promise.allSettled([
      apiAuthFetch<TApiListResponse<TBooking>>("/bookings?limit=100"),
      apiAuthFetch<TApiListResponse<TPayment, TPaymentSummary>>(
        "/payments?limit=100"
      ),
      apiFetch<TApiListResponse<TReview>>("/reviews?sort=latest&limit=100"),
    ]);

    const nextWarnings: string[] = [];

    if (bookingsRes.status === "fulfilled") {
      setBookings(
        Array.isArray(bookingsRes.value.data) ? bookingsRes.value.data : []
      );
    } else {
      nextWarnings.push("Bookings could not be loaded.");
    }

    if (paymentsRes.status === "fulfilled") {
      setPayments(
        Array.isArray(paymentsRes.value.data) ? paymentsRes.value.data : []
      );
      setPaymentSummary(
        paymentsRes.value.summary ?? {
          totalTransactions: 0,
          paidTransactions: 0,
          totalPaidAmount: 0,
        }
      );
    } else {
      nextWarnings.push("Payments could not be loaded.");
    }

    if (reviewsRes.status === "fulfilled") {
      setReviews(
        Array.isArray(reviewsRes.value.data) ? reviewsRes.value.data : []
      );
    } else {
      nextWarnings.push("Reviews could not be loaded.");
    }

    setWarnings(nextWarnings);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.bookingStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.customerName.toLowerCase().includes(q) ||
        (b.packageSnapshot?.name || "").toLowerCase().includes(q) ||
        b.eventType.toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery, statusFilter]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (!q) return true;
      return (
        (p.customerName || "").toLowerCase().includes(q) ||
        (p.packageName || "").toLowerCase().includes(q) ||
        (p.transactionId || "").toLowerCase().includes(q) ||
        (p.status || "").toLowerCase().includes(q)
      );
    });
  }, [payments, searchQuery]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (ratingFilter !== "ALL" && String(r.rating) !== ratingFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.packageName.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, searchQuery, ratingFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Bookings & Oversight
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor all platform bookings, Stripe payments, and verified
            customer reviews.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadData}
          disabled={loading}
          className="w-fit gap-1.5"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div
          role="alert"
          className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          {warnings.map((w) => (
            <p key={w} className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{w}</span>
            </p>
          ))}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Bookings
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : bookings.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Paid Revenue
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : formatCurrency(paymentSummary.totalPaidAmount)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Reviews
              </p>
              <p className="mt-1 text-2xl font-bold">
                {loading ? "—" : reviews.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              <Star className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        {(
          [
            { id: "bookings", label: "Bookings", icon: CalendarCheck, count: bookings.length },
            { id: "payments", label: "Payments", icon: CreditCard, count: payments.length },
            { id: "reviews", label: "Reviews", icon: Star, count: reviews.length },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <Button
              key={tab.id}
              type="button"
              variant={active ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setActiveTab(tab.id);
                setSearchQuery("");
              }}
              className="gap-1.5"
            >
              <Icon className="h-4 w-4" />
              {tab.label}
              <Badge
                variant={active ? "secondary" : "outline"}
                className="ml-1 px-1.5 py-0 text-[10px]"
              >
                {tab.count}
              </Badge>
            </Button>
          );
        })}
      </div>

      {/* Search & Contextual Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={
              activeTab === "bookings"
                ? "Search by client, package, or event type..."
                : activeTab === "payments"
                  ? "Search by client, package, or transaction ID..."
                  : "Search by client, package, or comment..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {activeTab === "bookings" && (
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | TBookingStatus)
            }
            aria-label="Filter bookings by status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-44"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === "ALL" ? "All Statuses" : s}
              </option>
            ))}
          </select>
        )}

        {activeTab === "reviews" && (
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label="Filter reviews by rating"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-40"
          >
            <option value="ALL">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
      ) : activeTab === "bookings" ? (
        filteredBookings.length === 0 ? (
          <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            No bookings match your search.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Event Date</th>
                  <th className="px-4 py-3">Guests</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Booking Status</th>
                  <th className="px-4 py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredBookings.map((booking) => (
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
                    <td className="px-4 py-3 text-muted-foreground">
                      {booking.guestCount}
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
        )
      ) : activeTab === "payments" ? (
        filteredPayments.length === 0 ? (
          <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            No payment transactions found.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredPayments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">
                      {payment.customerName || "Customer"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {payment.packageName || "Package"}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 font-mono text-xs text-muted-foreground">
                      {payment.transactionId || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      {formatCurrency(payment.amount, payment.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDate(payment.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredReviews.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          No customer reviews match your filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredReviews.map((review) => (
            <Card key={review._id}>
              <CardContent className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{review.packageName}</p>
                    <p className="text-xs text-muted-foreground">
                      by {review.customerName}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {review.rating}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  &ldquo;{review.comment}&rdquo;
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(review.createdAt)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}