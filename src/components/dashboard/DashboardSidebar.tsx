"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CalendarCheck,
  ClipboardList,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  Package,
  Star,
  User,
  UserCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getRoleLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TUserRole } from "@/types";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  match: (pathname: string, tab: string | null) => boolean;
};

const getNavItems = (role: TUserRole): NavItem[] => {
  if (role === "admin") {
    return [
      {
        href: "/dashboard/admin",
        label: "Admin Overview",
        icon: LayoutDashboard,
        match: (p) => p === "/dashboard/admin",
      },
      {
        href: "/dashboard/admin/managers",
        label: "Managers",
        icon: UserCheck,
        match: (p) => p.startsWith("/dashboard/admin/managers"),
      },
      {
        href: "/dashboard/admin/customers",
        label: "Customers",
        icon: Users,
        match: (p) => p.startsWith("/dashboard/admin/customers"),
      },
      {
        href: "/dashboard/admin/categories",
        label: "Categories",
        icon: FolderKanban,
        match: (p) => p.startsWith("/dashboard/admin/categories"),
      },
      {
        href: "/dashboard/admin/packages",
        label: "Packages",
        icon: Package,
        match: (p) => p.startsWith("/dashboard/admin/packages"),
      },
      {
        href: "/dashboard/admin/oversight",
        label: "Bookings & Oversight",
        icon: ClipboardList,
        match: (p) => p.startsWith("/dashboard/admin/oversight"),
      },
      {
        href: "/dashboard/profile",
        label: "Profile",
        icon: User,
        match: (p) => p === "/dashboard/profile",
      },
      {
        href: "/packages",
        label: "Browse Packages",
        icon: UtensilsCrossed,
        match: (p) => p.startsWith("/packages"),
      },
    ];
  }

  if (role === "manager") {
    return [
      {
        href: "/dashboard/manager",
        label: "Bookings",
        icon: CalendarCheck,
        match: (p, tab) =>
          p === "/dashboard/manager" && (!tab || tab === "bookings"),
      },
      {
        href: "/dashboard/manager/packages",
        label: "My Packages",
        icon: Package,
        match: (p) => p.startsWith("/dashboard/manager/packages"),
      },
      {
        href: "/dashboard/manager?tab=payments",
        label: "Payments",
        icon: CreditCard,
        match: (p, tab) => p === "/dashboard/manager" && tab === "payments",
      },
      {
        href: "/dashboard/profile",
        label: "Profile",
        icon: User,
        match: (p) => p === "/dashboard/profile",
      },
      {
        href: "/packages",
        label: "Browse Packages",
        icon: UtensilsCrossed,
        match: (p) => p.startsWith("/packages"),
      },
    ];
  }

  return [
    {
      href: "/dashboard/customer",
      label: "My Bookings",
      icon: CalendarCheck,
      match: (p, tab) =>
        p === "/dashboard/customer" && (!tab || tab === "bookings"),
    },
    {
      href: "/dashboard/customer?tab=payments",
      label: "Payment History",
      icon: CreditCard,
      match: (p, tab) => p === "/dashboard/customer" && tab === "payments",
    },
    {
      href: "/dashboard/customer?tab=reviews",
      label: "My Reviews",
      icon: Star,
      match: (p, tab) => p === "/dashboard/customer" && tab === "reviews",
    },
    {
      href: "/dashboard/profile",
      label: "Profile",
      icon: User,
      match: (p) => p === "/dashboard/profile",
    },
    {
      href: "/packages",
      label: "Browse Packages",
      icon: UtensilsCrossed,
      match: (p) => p.startsWith("/packages"),
    },
  ];
};

type DashboardSidebarProps = {
  role: TUserRole;
  userName: string;
};

export function DashboardSidebar({ role, userName }: DashboardSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab");
  const navItems = getNavItems(role);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r bg-muted/20 lg:block">
        <div className="sticky top-16 space-y-6 p-5">
          <div className="space-y-1.5 border-b pb-4">
            <p className="truncate text-sm font-semibold">{userName}</p>
            <Badge variant="secondary" className="text-xs">
              {getRoleLabel(role)}
            </Badge>
          </div>

          <nav className="space-y-1" aria-label="Dashboard">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname, activeTab);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile / Tablet Horizontal Nav */}
      <div className="border-b bg-muted/20 px-4 py-2.5 lg:hidden">
        <nav
          className="flex gap-2 overflow-x-auto pb-0.5"
          aria-label="Dashboard mobile"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname, activeTab);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}