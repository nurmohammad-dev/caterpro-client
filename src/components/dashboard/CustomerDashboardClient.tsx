"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { ReviewModal } from "@/components/dashboard/ReviewModal";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiAuthFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TApiResponse,
  TBooking,
  TBookingStatus,
  TCheckoutSessionResponse,
  TPayment,
  TPaymentSummary,
  TReview,
} from "@/types";

type TDashboardTab = "bookings" | "payments" | "reviews";

const STATUS_FILTER_OPTIONS: Array<"ALL" | TBookingStatus> = [
  "ALL",
  "Pending",
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
];

export function CustomerDashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: TDashboardTab =
    rawTab === "payments" || rawTab === "reviews" ? rawTab : "bookings";

  const [bookings, setBookings] = useState<TBooking[]>([]);
  const [payments, setPayments] = useState<TPayment[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<TPaymentSummary>({
    totalTransactions: 0,
    paidTransactions: 0,
    totalPaidAmount: 0,
  });
  const [reviews, setReviews] = useState<TReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TBookingStatus>("ALL");

  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);
  const [reviewBooking, setReviewBooking] = useState<TBooking | null>(null);

  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [bookingsRes, paymentsRes, reviewsRes] = await Promise.all([
        apiAuthFetch<TApiListResponse<TBooking>>("/bookings?limit=50"),
        apiAuthFetch<TApiListResponse<TPayment, TPaymentSummary>>(
          "/payments?limit=50"
        ),
        apiAuthFetch<TApiListResponse<TReview>>("/reviews?mine=true&limit=50"),
      ]);

      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : []);
      setPayments(Array.isArray(paymentsRes.data) ? paymentsRes.data : []);
      setPaymentSummary(
        paymentsRes.summary ?? {
          totalTransactions: 0,
          paidTransactions: 0,
          totalPaidAmount: 0,
        }
      );
      setReviews(Array.isArray(reviewsRes.data) ? reviewsRes.data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load your dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reviewsByBookingId = useMemo(() => {
    const map = new Map<string, TReview>();
    for (const review of reviews) {
      map.set(String(review.bookingId), review);
    }
    return map;
  }, [reviews]);

  const stats = useMemo(() => {
    const total = bookings.length;
    const active = bookings.filter((b) =>
      ["Pending", "Confirmed", "Preparation", "In Progress"].includes(
        b.bookingStatus
      )
    ).length;
    const completed = bookings.filter(
      (b) => b.bookingStatus === "Completed"
    ).length;
    const awaitingPayment = bookings.filter(
      (b) => b.bookingStatus === "Completed" && b.paymentStatus !== "Paid"
    ).length;

    return {
      total,
      active,
      completed,
      awaitingPayment,
      totalPaid: paymentSummary.totalPaidAmount,
    };
  }, [bookings, paymentSummary.totalPaidAmount]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.bookingStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const pkgName = (b.packageSnapshot?.name || "").toLowerCase();
      const eventType = (b.eventType || "").toLowerCase();
      const location = (b.location || "").toLowerCase();
      return (
        pkgName.includes(q) || eventType.includes(q) || location.includes(q)
      );
    });
  }, [bookings, searchQuery, statusFilter]);

  const switchTab = (tab: TDashboardTab) => {
    const url =
      tab === "bookings"
        ? "/dashboard/customer"
        : `/dashboard/customer?tab=${tab}`;
    router.replace(url, { scroll: false });
  };

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingId(bookingId);
    setError(null);
    setNotice(null);

    try {
      const res = await apiAuthFetch<TApiResponse<TBooking>>(
        `/bookings/${encodeURIComponent(bookingId)}/cancel`,
        { method: "PATCH" }
      );
      setBookings((prev) =>
        prev.map((item) => (item._id === bookingId ? res.data : item))
      );
      setConfirmCancelId(null);
      setNotice("Booking cancelled successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not cancel the booking."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const handlePayNow = async (bookingId: string) => {
    setPayingBookingId(bookingId);
    setError(null);
    setNotice(null);

    try {
      const res = await apiAuthFetch<TApiResponse<TCheckoutSessionResponse>>(
        "/payments/create-checkout-session",
        {
          method: "POST",
          body: JSON.stringify({ bookingId }),
        }
      );

      if (!res.data?.checkoutUrl) {
        throw new Error("Stripe checkout URL was not returned by the server.");
      }

      window.location.assign(res.data.checkoutUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start Stripe checkout. Please try again."
      );
      setPayingBookingId(null);
    }
  };

  const handleReviewSubmitted = (newReview: TReview) => {
    setReviews((prev) => [newReview, ...prev]);
    setReviewBooking(null);
    setNotice("Thank you! Your review has been published.");
  };

  const handleDeleteReview = async (reviewId: string) => {
    setDeletingReviewId(reviewId);
    setError(null);
    setNotice(null);

    try {
      await apiAuthFetch(`/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
      });
      setReviews((prev) => prev.filter((item) => item._id !== reviewId));
      setConfirmDeleteReviewId(null);
      setNotice("Review deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete review."
      );
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Customer Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your catering requests, complete post-event payments, and
            manage your reviews.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Refresh
          </Button>
          <Link
            href="/packages"
            className={cn(buttonVariants({ size: "sm" }))}
          >
            New Booking
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Bookings
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.total}</p>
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
                Active Events
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.active}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Awaiting Payment
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.awaitingPayment}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <CreditCard className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Paid
              </p>
              <p className="mt-1 text-2xl font-bold">
                {formatCurrency(stats.totalPaid)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Wallet className="h-5 w-5" />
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

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        {[
          { key: "bookings" as const, label: `Bookings (${bookings.length})` },
          { key: "payments" as const, label: `Payments (${payments.length})` },
          { key: "reviews" as const, label: `Reviews (${reviews.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => switchTab(tab.key)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              activeTab === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border bg-muted/40"
            />
          ))}
        </div>
      ) : activeTab === "bookings" ? (
        <div className="space-y-4">
          {/* Search & Status Filter */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by package name, event type, or venue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | TBookingStatus)
              }
              aria-label="Filter bookings by status"
              className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-48"
            >
              {STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "ALL" ? "All Statuses" : option}
                </option>
              ))}
            </select>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <p className="text-sm font-medium">No bookings match your view</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {bookings.length === 0
                  ? "Browse available catering packages to submit your first request."
                  : "Try clearing the search query or selecting a different status filter."}
              </p>
              {bookings.length === 0 && (
                <Link
                  href="/packages"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "mt-4"
                  )}
                >
                  Browse Packages
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const existingReview = reviewsByBookingId.get(booking._id);
                const canCancel = booking.bookingStatus === "Pending";
                const canPay =
                  booking.bookingStatus === "Completed" &&
                  booking.paymentStatus !== "Paid";
                const canReview =
                  booking.bookingStatus === "Completed" && !existingReview;

                return (
                  <Card key={booking._id}>
                    <CardContent className="space-y-4 p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold">
                              {booking.packageSnapshot?.name || "Catering Package"}
                            </h3>
                            <BookingStatusBadge status={booking.bookingStatus} />
                            <PaymentStatusBadge status={booking.paymentStatus} />
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>{booking.eventType}</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {formatDate(booking.eventDate)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              {booking.guestCount} guests
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {booking.location}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 sm:text-right">
                          <p className="text-lg font-bold text-primary">
                            {formatCurrency(booking.totalAmount)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(booking.pricePerPerson)} / person
                          </p>
                        </div>
                      </div>

                      {booking.specialInstructions && (
                        <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                          <strong className="text-foreground">Note:</strong>{" "}
                          {booking.specialInstructions}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                        <Link
                          href={`/packages/${booking.packageId}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          View package
                          <ExternalLink className="h-3 w-3" />
                        </Link>

                        <div className="flex flex-wrap items-center gap-2">
                          {booking.paymentStatus === "Paid" &&
                            booking.transactionId && (
                              <span className="rounded bg-muted px-2 py-1 font-mono text-[11px] text-muted-foreground">
                                {booking.transactionId}
                              </span>
                            )}

                          {existingReview && (
                            <span className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              Reviewed ({existingReview.rating}/5)
                            </span>
                          )}

                          {canReview && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setReviewBooking(booking)}
                              className="gap-1.5"
                            >
                              <Star className="h-3.5 w-3.5" />
                              Leave Review
                            </Button>
                          )}

                          {canPay && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handlePayNow(booking._id)}
                              disabled={payingBookingId === booking._id}
                              className="gap-1.5"
                            >
                              {payingBookingId === booking._id ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Redirecting...
                                </>
                              ) : (
                                <>
                                  <CreditCard className="h-3.5 w-3.5" />
                                  Pay Now
                                </>
                              )}
                            </Button>
                          )}

                          {canCancel &&
                            (confirmCancelId === booking._id ? (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={cancellingId === booking._id}
                                  onClick={() =>
                                    handleCancelBooking(booking._id)
                                  }
                                >
                                  {cancellingId === booking._id
                                    ? "Cancelling..."
                                    : "Confirm Cancel"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={cancellingId === booking._id}
                                  onClick={() => setConfirmCancelId(null)}
                                >
                                  Keep
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfirmCancelId(booking._id)}
                              >
                                Cancel Booking
                              </Button>
                            ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : activeTab === "payments" ? (
        <div className="space-y-4">
          {payments.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              No payment transactions yet. You can pay online after an event is
              marked Completed.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-muted/20">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                        {payment.transactionId}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {payment.packageName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        {formatCurrency(payment.amount, payment.currency)}
                      </td>
                      <td className="px-4 py-3 capitalize text-muted-foreground">
                        {payment.provider}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={payment.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDate(payment.paidAt || payment.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              You haven&apos;t submitted any reviews yet. Completed events can
              be rated from the Bookings tab.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {reviews.map((review) => (
                <Card key={review._id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">
                          {review.packageName}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(review.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={
                              i < review.rating
                                ? "h-4 w-4 fill-amber-400 text-amber-400"
                                : "h-4 w-4 text-muted-foreground/30"
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-foreground/90">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    <div className="flex justify-end border-t pt-3">
                      {confirmDeleteReviewId === review._id ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={deletingReviewId === review._id}
                            onClick={() => handleDeleteReview(review._id)}
                          >
                            {deletingReviewId === review._id
                              ? "Deleting..."
                              : "Confirm Delete"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={deletingReviewId === review._id}
                            onClick={() => setConfirmDeleteReviewId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteReviewId(review._id)}
                          className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={handleReviewSubmitted}
        />
      )}
    </div>
  );
}