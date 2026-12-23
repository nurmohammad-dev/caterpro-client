import type { Metadata } from "next";
import { AdminUsersClient } from "@/components/dashboard/AdminUsersClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Manage Catering Managers — CaterPro",
};

export default function AdminManagersPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminUsersClient
        initialRole="manager"
        title="Manage Catering Managers"
        subtitle="Inspect registered catering managers, review their packages and revenue, and authorize roles."
      />
    </RoleGuard>
  );
}