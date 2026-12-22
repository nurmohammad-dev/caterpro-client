import type { Metadata } from "next";
import { AdminOverviewClient } from "@/components/dashboard/AdminOverviewClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Admin Dashboard — CaterPro",
};

export default function AdminDashboardPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminOverviewClient />
    </RoleGuard>
  );
}