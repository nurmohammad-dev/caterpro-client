import { Suspense } from "react";
import type { Metadata } from "next";
import { ManagerDashboardClient } from "@/components/dashboard/ManagerDashboardClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Manager Dashboard — CaterPro",
};

export default function ManagerDashboardPage() {
  return (
    <RoleGuard allowedRoles={["manager"]}>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl border bg-muted/40" />
        }
      >
        <ManagerDashboardClient />
      </Suspense>
    </RoleGuard>
  );
}