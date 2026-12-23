import type { Metadata } from "next";
import { AdminUsersClient } from "@/components/dashboard/AdminUsersClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Manage Customers — CaterPro",
};

export default function AdminCustomersPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminUsersClient
        initialRole="customer"
        title="Manage Customers"
        subtitle="Search registered customers, view booking history, and promote authorized users to Manager or Admin."
      />
    </RoleGuard>
  );
}