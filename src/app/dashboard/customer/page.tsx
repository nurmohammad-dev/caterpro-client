import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerDashboardClient } from "@/components/dashboard/CustomerDashboardClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Customer Dashboard — CaterPro",
};

export default function CustomerDashboardPage() {
  return (
    <RoleGuard allowedRoles={["customer"]}>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
        }
      >
        <CustomerDashboardClient />
      </Suspense>
    </RoleGuard>
  );
}