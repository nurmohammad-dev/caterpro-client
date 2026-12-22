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
  Users,
  Wallet,
} from "lucide-react";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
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
  TPayment,
  TPaymentSummary,
} from "@/types";

type TManagerTab = "bookings" | "payments";

type TStatusAction = {
  status: TBookingStatus;
  label: string;
  variant: "default" | "destructive" | "outline";
  requiresConfirm?: boolean;
};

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

// Matches the server-side catering booking lifecycle
const MANAGER_NEXT_ACTIONS: Partial<Record<TBookingStatus, TStatusAction[]>> = {
  Pending: [
    { status: "Confirmed", label: "Accept", variant: "default" },
    {
      status: "Rejected",
      label: "Reject",
      variant: "destructive",
      requiresConfirm: true,
    },
  ],
  Confirmed: [
    { status: "Preparation", label: "Start Preparation", variant: "default" },
  ],
  Preparation: [
    { status: "In Progress", label: "Mark In Progress", variant: "default" },
  ],
  "In Progress": [
    {
      status: "Completed",
      label: "Mark Completed",
      variant: "default",
      requiresConfirm: true,
    },
  ],
};

export function ManagerDashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: TManagerTab = rawTab === "payments" ? "payments" : "bookings";

  const [bookings, setBookings] = useState<TBooking[]>([]);
  const [payments, setPayments] = useState<TPayment[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<TPaymentSummary>({
    totalTransactions: 0,
    paidTransactions: 0,
    totalPaidAmount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TBookingStatus>("ALL");
  const [paymentSearch, setPaymentSearch] = useState("");

  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    bookingId: string;
    status: TBookingStatus;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [bookingsRes, paymentsRes] = await Promise.all([
        apiAuthFetch<TApiListResponse<TBooking>>("/bookings?limit=50"),
        apiAuthFetch<TApiListResponse<TPayment, TPaymentSummary>>(
          "/payments?limit=50"
        ),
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load manager dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const pending = bookings.filter((b) => b.bookingStatus === "Pending").length;
    const active = bookings.filter((b) =>
      ["Confirmed", "Preparation", "In Progress"].includes(b.bookingStatus)
    ).length;
    const completed = bookings.filter(
      (b) => b.bookingStatus === "Completed"
    ).length;

    return {
      total: bookings.length,
      pending,
      active,
      completed,
      revenue: paymentSummary.totalPaidAmount,
    };
  }, [bookings, paymentSummary.totalPaidAmount]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "ALL" && b.bookingStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (b.packageSnapshot?.name || "").toLowerCase().includes(q) ||
        (b.customerName || "").toLowerCase().includes(q) ||
        (b.customerEmail || "").toLowerCase().includes(q) ||
        (b.eventType || "").toLowerCase().includes(q) ||
        (b.location || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery, statusFilter]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        (p.transactionId || "").toLowerCase().includes(q) ||
        (p.packageName || "").toLowerCase().includes(q) ||
        (p.customerName || "").toLowerCase().includes(q) ||
        (p.customerEmail || "").toLowerCase().includes(q)
    );
  }, [payments, paymentSearch]);

  const switchTab = (tab: TManagerTab) => {
    const url =
      tab === "bookings"
        ? "/dashboard/manager"
        : `/dashboard/manager?tab=${tab}`;
    router.replace(url, { scroll: false });
  };

  const handleUpdateStatus = async (
    bookingId: string,
    nextStatus: TBookingStatus
  ) => {
    setUpdatingBookingId(bookingId);
    setError(null);
    setNotice(null);

    try {
      const res = await apiAuthFetch<TApiResponse<TBooking>>(
        `/bookings/${encodeURIComponent(bookingId)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      setBookings((prev) =>
        prev.map((item) => (item._id === bookingId ? res.data : item))
      );
      setConfirmAction(null);
      setNotice(`Booking status updated to ${nextStatus}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update booking status."
      );
    } finally {
      setUpdatingBookingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manager Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage incoming catering requests, update event preparation stages,
            and review paid orders.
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

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Pending Requests
              </p>
              <p className="mt-1 text-2xl font-bold">{stats.pending}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <Clock className="h-5 w-5" />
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
              <p className="mt-1 text-2xl font-bold">{stats.completed}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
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
                {formatCurrency(stats.revenue)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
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

      {/* Tab Content */}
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
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by customer, package, event type, or venue..."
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
              <p className="text-sm font-medium">No bookings found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {bookings.length === 0
                  ? "Incoming customer booking requests for your packages will appear here."
                  : "Try adjusting your search or status filter."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const actions = MANAGER_NEXT_ACTIONS[booking.bookingStatus] ?? [];
                const isUpdating = updatingBookingId === booking._id;
                const isConfirmingThis =
                  confirmAction?.bookingId === booking._id;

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

                          <p className="text-xs font-medium text-foreground/90">
                            Client: {booking.customerName} (
                            <span className="text-muted-foreground">
                              {booking.customerEmail}
                            </span>
                            )
                          </p>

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
                          <strong className="text-foreground">
                            Client Note:
                          </strong>{" "}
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
                          {isConfirmingThis && confirmAction ? (
                            <>
                              <span className="text-xs text-muted-foreground">
                                Set status to{" "}
                                <strong className="text-foreground">
                                  {confirmAction.status}
                                </strong>
                                ?
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant={
                                  confirmAction.status === "Rejected"
                                    ? "destructive"
                                    : "default"
                                }
                                disabled={isUpdating}
                                onClick={() =>
                                  handleUpdateStatus(
                                    booking._id,
                                    confirmAction.status
                                  )
                                }
                              >
                                {isUpdating ? (
                                  <>
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Updating...
                                  </>
                                ) : (
                                  "Confirm"
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isUpdating}
                                onClick={() => setConfirmAction(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : actions.length > 0 ? (
                            actions.map((action) => (
                              <Button
                                key={action.status}
                                type="button"
                                size="sm"
                                variant={action.variant}
                                disabled={isUpdating}
                                onClick={() => {
                                  if (action.requiresConfirm) {
                                    setConfirmAction({
                                      bookingId: booking._id,
                                      status: action.status,
                                    });
                                  } else {
                                    handleUpdateStatus(
                                      booking._id,
                                      action.status
                                    );
                                  }
                                }}
                              >
                                {isUpdating ? (
                                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                ) : null}
                                {action.label}
                              </Button>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {booking.bookingStatus === "Completed" &&
                              booking.paymentStatus !== "Paid"
                                ? "Awaiting customer payment"
                                : "No further status actions"}
                            </span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search transaction, client, or package..."
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>
                {paymentSummary.paidTransactions} paid of{" "}
                {paymentSummary.totalTransactions} transactions
              </span>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              No payment records found for your catering bookings yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredPayments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-muted/20">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                        {payment.transactionId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{payment.customerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {payment.customerEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {payment.packageName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">
                        {formatCurrency(payment.amount, payment.currency)}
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
      )}
    </div>
  );
}