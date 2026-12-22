import type { TUserRole } from "@/types";

export const formatCurrency = (
  amount: number,
  currency: string = "BDT"
): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `৳${safeAmount.toLocaleString("en-US")}`;
  }
};

export const formatDate = (dateInput: string | Date): string => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "N/A";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export const getInitials = (name?: string | null): string => {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getUserRole = (user: unknown): TUserRole => {
  if (user && typeof user === "object" && "role" in user) {
    const role = (user as { role?: unknown }).role;
    if (role === "admin" || role === "manager" || role === "customer") {
      return role;
    }
  }
  return "customer";
};

export const getDashboardPath = (role: TUserRole): string => {
  if (role === "admin") return "/dashboard/admin";
  if (role === "manager") return "/dashboard/manager";
  return "/dashboard/customer";
};

export const getRoleLabel = (role: TUserRole): string => {
  if (role === "admin") return "Admin";
  if (role === "manager") return "Catering Manager";
  return "Customer";
};

// Prevent open-redirect attacks by allowing only relative internal paths
export const getSafeRedirectPath = (
  callbackUrl: string | null,
  fallbackRole: TUserRole
): string => {
  if (
    callbackUrl &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/login") &&
    !callbackUrl.startsWith("/register")
  ) {
    return callbackUrl;
  }
  return getDashboardPath(fallbackRole);
};