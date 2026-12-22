import type { Metadata } from "next";
import { AdminCategoriesClient } from "@/components/dashboard/AdminCategoriesClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Manage Categories — CaterPro",
};

export default function AdminCategoriesPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminCategoriesClient />
    </RoleGuard>
  );
}