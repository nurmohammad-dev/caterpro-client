"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Star,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiAuthFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import {
  formatCurrency,
  formatDate,
  getInitials,
  getRoleLabel,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  TApiListResponse,
  TApiResponse,
  TBooking,
  TPaginationMeta,
  TUserRole,
} from "@/types";

export type TAdminUser = {
  _id: string;
  name: string;
  email: string;
  role: TUserRole;
  image?: string;
  emailVerified?: boolean;
  isActive?: boolean;
  contactNumber?: string;
  address?: string;
  businessName?: string;
  description?: string;
  businessImage?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TUserSummary = {
  totalUsers: number;
  admins: number;
  managers: number;
  customers: number;
  activeUsers?: number;
  inactiveUsers?: number;
};

type TUpcomingEvent = {
  _id: string;
  packageId: string;
  packageSnapshot?: { name?: string; categoryName?: string };
  customerName?: string;
  eventType: string;
  eventDate: string;
  location: string;
  guestCount: number;
  totalAmount: number;
  bookingStatus: TBooking["bookingStatus"];
  paymentStatus: TBooking["paymentStatus"];
};

type TManagerDetailAnalytics = {
  overview: {
    totalPackages: number;
    availablePackages: number;
    totalBookings: number;
    pendingRequests: number;
    activeEvents: number;
    completedEvents: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    totalRevenue: number;
    averageRating: number;
    totalReviews: number;
  };
  topPackages: Array<{
    packageId: string;
    packageName: string;
    categoryName: string;
    bookingsCount: number;
    paidRevenue: number;
  }>;
  upcomingEvents: TUpcomingEvent[];
};

type TCustomerDetailAnalytics = {
  overview: {
    totalBookings: number;
    pendingBookings: number;
    activeEvents: number;
    completedBookings: number;
    awaitingPaymentCount: number;
    awaitingPaymentAmount: number;
    totalSpent: number;
    paidPayments: number;
    reviewsSubmitted: number;
  };
  upcomingEvents: TUpcomingEvent[];
};

type TRoleTab = "ALL" | TUserRole;
type TStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

type AdminUsersClientProps = {
  initialRole?: TRoleTab;
  title?: string;
  subtitle?: string;
};

const PAGE_LIMIT = 10;

const ROLE_BADGE_CLASSES: Record<TUserRole, string> = {
  admin:
    "border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300",
  manager:
    "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  customer:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

const STATUS_BADGE_CLASSES = {
  active:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  inactive:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function AdminUsersClient({
  initialRole = "ALL",
  title = "Manage Users",
  subtitle = "Search registered accounts, inspect activity, assign roles, and control account access.",
}: AdminUsersClientProps) {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const currentUserEmail = session?.user?.email?.toLowerCase();

  const [roleFilter, setRoleFilter] = useState<TRoleTab>(initialRole);
  const [statusFilter, setStatusFilter] = useState<TStatusFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<TAdminUser[]>([]);
  const [summary, setSummary] = useState<TUserSummary>({
    totalUsers: 0,
    admins: 0,
    managers: 0,
    customers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  });
  const [meta, setMeta] = useState<TPaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [draftRoles, setDraftRoles] = useState<Record<string, TUserRole>>({});
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(
    null
  );

  // Detail modal state
  const [selectedUser, setSelectedUser] = useState<TAdminUser | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [managerDetail, setManagerDetail] =
    useState<TManagerDetailAnalytics | null>(null);
  const [customerDetail, setCustomerDetail] =
    useState<TCustomerDetailAnalytics | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedUser(null);
    };
    if (selectedUser) {
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }
  }, [selectedUser]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_LIMIT),
    });

    if (roleFilter !== "ALL") {
      params.set("role", roleFilter);
    }
    if (statusFilter === "ACTIVE") {
      params.set("isActive", "true");
    } else if (statusFilter === "INACTIVE") {
      params.set("isActive", "false");
    }
    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }

    try {
      const res = await apiAuthFetch<
        TApiListResponse<TAdminUser, TUserSummary>
      >(`/users?${params.toString()}`);

      const list = Array.isArray(res.data) ? res.data : [];
      setUsers(list);
      if (res.summary) {
        setSummary({
          totalUsers: res.summary.totalUsers ?? 0,
          admins: res.summary.admins ?? 0,
          managers: res.summary.managers ?? 0,
          customers: res.summary.customers ?? 0,
          activeUsers: res.summary.activeUsers ?? 0,
          inactiveUsers: res.summary.inactiveUsers ?? 0,
        });
      }
      setMeta(
        res.meta ?? {
          page,
          limit: PAGE_LIMIT,
          total: list.length,
          totalPages: list.length > 0 ? 1 : 0,
        }
      );

      const nextDrafts: Record<string, TUserRole> = {};
      for (const user of list) {
        nextDrafts[user._id] = user.role;
      }
      setDraftRoles(nextDrafts);
      setConfirmDeactivateId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load users list."
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, roleFilter, statusFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleTabChange = (nextRole: TRoleTab) => {
    setRoleFilter(nextRole);
    setConfirmDeactivateId(null);
    setPage(1);
  };

  const handleStatusFilterChange = (nextStatus: TStatusFilter) => {
    setStatusFilter(nextStatus);
    setConfirmDeactivateId(null);
    setPage(1);
  };

  const handleRoleUpdate = async (user: TAdminUser) => {
    const nextRole = draftRoles[user._id];
    if (!nextRole || nextRole === user.role) return;

    setUpdatingRoleId(user._id);
    setError(null);
    setNotice(null);

    try {
      await apiAuthFetch<TApiResponse<TAdminUser>>(
        `/users/${encodeURIComponent(user._id)}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: nextRole }),
        }
      );

      setNotice(
        `Updated "${user.name}" role from ${getRoleLabel(user.role)} to ${getRoleLabel(nextRole)}.`
      );
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update user role."
      );
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleStatusToggle = async (user: TAdminUser, nextActive: boolean) => {
    setUpdatingStatusId(user._id);
    setError(null);
    setNotice(null);

    try {
      await apiAuthFetch<TApiResponse<TAdminUser>>(
        `/users/${encodeURIComponent(user._id)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ isActive: nextActive }),
        }
      );

      setConfirmDeactivateId(null);
      setSelectedUser((prev) =>
        prev && prev._id === user._id ? { ...prev, isActive: nextActive } : prev
      );
      setNotice(
        nextActive
          ? `Activated "${user.name}" account.`
          : `Deactivated "${user.name}" account.`
      );
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update account status."
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const openDetails = async (user: TAdminUser) => {
    setSelectedUser(user);
    setManagerDetail(null);
    setCustomerDetail(null);
    setDetailError(null);

    if (user.role === "admin") {
      return;
    }

    setDetailLoading(true);
    try {
      if (user.role === "manager") {
        const res = await apiAuthFetch<TApiResponse<TManagerDetailAnalytics>>(
          `/analytics/manager?managerEmail=${encodeURIComponent(user.email)}&months=6`
        );
        setManagerDetail(res.data);
      } else {
        const res = await apiAuthFetch<TApiResponse<TCustomerDetailAnalytics>>(
          `/analytics/customer?customerEmail=${encodeURIComponent(user.email)}`
        );
        setCustomerDetail(res.data);
      }
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Could not load account activity details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const isSelf = (user: TAdminUser): boolean =>
    Boolean(
      (currentUserId && user._id === currentUserId) ||
        (currentUserEmail && user.email.toLowerCase() === currentUserEmail)
    );

  const hasSelectedProfileDetails = Boolean(
    selectedUser &&
      (selectedUser.businessName ||
        selectedUser.description ||
        selectedUser.contactNumber ||
        selectedUser.address ||
        selectedUser.businessImage)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="w-fit gap-1.5"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Role Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-bold">{summary.totalUsers}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {summary.activeUsers ?? 0} active &middot;{" "}
                {summary.inactiveUsers ?? 0} inactive
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Customers
              </p>
              <p className="mt-1 text-2xl font-bold">{summary.customers}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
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
              <p className="mt-1 text-2xl font-bold">{summary.managers}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
              <UserCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Admins
              </p>
              <p className="mt-1 text-2xl font-bold">{summary.admins}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600">
              <Shield className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Helper note when viewing Managers */}
      {roleFilter === "manager" && (
        <div className="rounded-lg border border-blue-500/25 bg-blue-500/5 px-4 py-3 text-xs text-muted-foreground sm:text-sm">
          To authorize a new Catering Manager, switch to the{" "}
          <button
            type="button"
            onClick={() => handleTabChange("customer")}
            className="font-semibold text-primary underline underline-offset-2"
          >
            Customers
          </button>{" "}
          tab and update a registered user&apos;s role to{" "}
          <strong className="text-foreground">Catering Manager</strong>.
        </div>
      )}

      {/* Alerts */}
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

      {/* Role Tabs, Status Filter & Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "ALL", label: "All Users", count: summary.totalUsers },
              { id: "manager", label: "Managers", count: summary.managers },
              { id: "customer", label: "Customers", count: summary.customers },
              { id: "admin", label: "Admins", count: summary.admins },
            ] as const
          ).map((tab) => {
            const active = roleFilter === tab.id;
            return (
              <Button
                key={tab.id}
                type="button"
                variant={active ? "default" : "outline"}
                size="sm"
                onClick={() => handleTabChange(tab.id)}
                className="gap-1.5"
              >
                {tab.label}
                <Badge
                  variant={active ? "secondary" : "outline"}
                  className="px-1.5 py-0 text-[10px]"
                >
                  {tab.count}
                </Badge>
              </Button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Filter users by account status"
            value={statusFilter}
            onChange={(e) =>
              handleStatusFilterChange(e.target.value as TStatusFilter)
            }
            className="h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 sm:w-40"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Deactivated</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name, email, or business..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center">
          <Users className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm font-semibold">No matching users found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try switching tabs, changing the status filter, or clearing your
            search query.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Change Role</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((user) => {
                const self = isSelf(user);
                const isActive = user.isActive !== false;
                const selectedDraft = draftRoles[user._id] ?? user.role;
                const roleChanged = selectedDraft !== user.role;
                const busyRole = updatingRoleId === user._id;
                const busyStatus = updatingStatusId === user._id;
                const isConfirmingDeactivate =
                  confirmDeactivateId === user._id;

                return (
                  <tr
                    key={user._id}
                    className={cn(
                      "hover:bg-muted/20",
                      !isActive && "bg-muted/10 opacity-85"
                    )}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-xs font-semibold">
                          {user.image ? (
                            <img
                              src={user.image}
                              alt={user.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            getInitials(user.name)
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-medium">{user.name}</p>
                            {self && (
                              <Badge
                                variant="secondary"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                You
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {user.email}
                          </p>
                          {user.businessName && (
                            <p className="truncate text-[11px] text-primary/90">
                              {user.businessName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", ROLE_BADGE_CLASSES[user.role])}
                      >
                        {getRoleLabel(user.role)}
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-xs",
                          isActive
                            ? STATUS_BADGE_CLASSES.active
                            : STATUS_BADGE_CLASSES.inactive
                        )}
                      >
                        {isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {user.createdAt ? formatDate(user.createdAt) : "—"}
                    </td>

                    <td className="px-4 py-3">
                      {self ? (
                        <span className="text-xs text-muted-foreground">
                          Protected (own account)
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Select role for ${user.name}`}
                            value={selectedDraft}
                            disabled={busyRole || busyStatus}
                            onChange={(e) =>
                              setDraftRoles((prev) => ({
                                ...prev,
                                [user._id]: e.target.value as TUserRole,
                              }))
                            }
                            className="h-8 rounded-md border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                          >
                            <option value="customer">Customer</option>
                            <option value="manager">Catering Manager</option>
                            <option value="admin">Admin</option>
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant={roleChanged ? "default" : "outline"}
                            disabled={!roleChanged || busyRole || busyStatus}
                            onClick={() => void handleRoleUpdate(user)}
                            className="h-8 px-2.5 text-xs"
                          >
                            {busyRole ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              "Save"
                            )}
                          </Button>
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!self &&
                          (isConfirmingDeactivate ? (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={busyStatus}
                                onClick={() =>
                                  void handleStatusToggle(user, false)
                                }
                                className="h-8 px-2.5 text-xs"
                              >
                                {busyStatus ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Confirm"
                                )}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busyStatus}
                                onClick={() => setConfirmDeactivateId(null)}
                                className="h-8 px-2.5 text-xs"
                              >
                                Cancel
                              </Button>
                            </>
                          ) : isActive ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyStatus || busyRole}
                              onClick={() => setConfirmDeactivateId(user._id)}
                              className="h-8 gap-1 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyStatus || busyRole}
                              onClick={() =>
                                void handleStatusToggle(user, true)
                              }
                              className="h-8 gap-1 border-emerald-500/40 px-2.5 text-xs text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                            >
                              {busyStatus ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Activate
                            </Button>
                          ))}

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void openDetails(user)}
                          className="h-8 gap-1 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
            <strong className="text-foreground">{meta.totalPages}</strong> (
            {meta.total} total)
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

      {/* User Activity Details Modal */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="User details"
          onClick={() => setSelectedUser(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-background p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-sm font-semibold">
                  {selectedUser.image ? (
                    <img
                      src={selectedUser.image}
                      alt={selectedUser.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(selectedUser.name)
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{selectedUser.name}</h2>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        ROLE_BADGE_CLASSES[selectedUser.role]
                      )}
                    >
                      {getRoleLabel(selectedUser.role)}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-xs",
                        selectedUser.isActive !== false
                          ? STATUS_BADGE_CLASSES.active
                          : STATUS_BADGE_CLASSES.inactive
                      )}
                    >
                      {selectedUser.isActive !== false
                        ? "Active"
                        : "Deactivated"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close details"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Contact / Manager Business Profile Section */}
              {hasSelectedProfileDetails && (
                <div className="space-y-2 rounded-xl border bg-muted/20 p-4 text-xs">
                  <div className="flex items-start gap-3">
                    {selectedUser.businessImage && (
                      <img
                        src={selectedUser.businessImage}
                        alt={selectedUser.businessName || selectedUser.name}
                        className="h-14 w-14 shrink-0 rounded-lg border object-cover"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      {selectedUser.businessName && (
                        <p className="flex items-center gap-1.5 text-sm font-semibold">
                          <Building2 className="h-4 w-4 shrink-0 text-primary" />
                          <span>{selectedUser.businessName}</span>
                        </p>
                      )}
                      {selectedUser.description && (
                        <p className="text-muted-foreground">
                          {selectedUser.description}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-muted-foreground">
                        {selectedUser.contactNumber && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3.5 w-3.5" />
                            {selectedUser.contactNumber}
                          </span>
                        )}
                        {selectedUser.address && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {selectedUser.address}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedUser.role === "admin" ? (
                <p className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                  Platform administrator account with full management access.
                  Joined{" "}
                  {selectedUser.createdAt
                    ? formatDate(selectedUser.createdAt)
                    : "N/A"}
                  .
                </p>
              ) : detailLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Loading account analytics...
                </div>
              ) : detailError ? (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{detailError}</span>
                </div>
              ) : selectedUser.role === "manager" && managerDetail ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">Packages</p>
                      <p className="mt-0.5 text-lg font-bold">
                        {managerDetail.overview.totalPackages}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {managerDetail.overview.availablePackages} available
                      </p>
                    </div>
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">Bookings</p>
                      <p className="mt-0.5 text-lg font-bold">
                        {managerDetail.overview.totalBookings}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {managerDetail.overview.completedEvents} completed
                      </p>
                    </div>
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">Revenue</p>
                      <p className="mt-0.5 text-lg font-bold text-emerald-600">
                        {formatCurrency(managerDetail.overview.totalRevenue)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {managerDetail.overview.awaitingPaymentCount} awaiting
                        pay
                      </p>
                    </div>
                  </div>

                  {managerDetail.overview.totalReviews > 0 && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span>
                        Average rating{" "}
                        <strong className="text-foreground">
                          {managerDetail.overview.averageRating.toFixed(1)} / 5
                        </strong>{" "}
                        from {managerDetail.overview.totalReviews} reviews
                      </span>
                    </div>
                  )}

                  {managerDetail.topPackages.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Top Packages</h3>
                      <div className="divide-y rounded-lg border">
                        {managerDetail.topPackages.map((pkg) => (
                          <div
                            key={pkg.packageId}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium">{pkg.packageName}</p>
                              <p className="text-muted-foreground">
                                {pkg.categoryName} &middot; {pkg.bookingsCount}{" "}
                                bookings
                              </p>
                            </div>
                            <span className="font-semibold">
                              {formatCurrency(pkg.paidRevenue)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {managerDetail.upcomingEvents.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Upcoming Events</h3>
                      <div className="divide-y rounded-lg border">
                        {managerDetail.upcomingEvents.map((ev) => (
                          <div
                            key={ev._id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium">
                                {ev.packageSnapshot?.name || ev.eventType}
                              </p>
                              <p className="text-muted-foreground">
                                {formatDate(ev.eventDate)} &middot;{" "}
                                {ev.guestCount} guests
                              </p>
                            </div>
                            <BookingStatusBadge status={ev.bookingStatus} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : selectedUser.role === "customer" && customerDetail ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">Bookings</p>
                      <p className="mt-0.5 text-lg font-bold">
                        {customerDetail.overview.totalBookings}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {customerDetail.overview.pendingBookings} pending
                      </p>
                    </div>
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">Completed</p>
                      <p className="mt-0.5 text-lg font-bold">
                        {customerDetail.overview.completedBookings}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {customerDetail.overview.reviewsSubmitted} reviews
                        posted
                      </p>
                    </div>
                    <div className="rounded-lg border bg-muted/20 p-3">
                      <p className="text-xs text-muted-foreground">
                        Total Spent
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-emerald-600">
                        {formatCurrency(customerDetail.overview.totalSpent)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {customerDetail.overview.awaitingPaymentCount} awaiting
                        pay
                      </p>
                    </div>
                  </div>

                  {customerDetail.upcomingEvents.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">
                        Upcoming Bookings
                      </h3>
                      <div className="divide-y rounded-lg border">
                        {customerDetail.upcomingEvents.map((ev) => (
                          <div
                            key={ev._id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium">
                                {ev.packageSnapshot?.name || ev.eventType}
                              </p>
                              <p className="text-muted-foreground">
                                {formatDate(ev.eventDate)} &middot;{" "}
                                {formatCurrency(ev.totalAmount)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <BookingStatusBadge status={ev.bookingStatus} />
                              <PaymentStatusBadge status={ev.paymentStatus} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}