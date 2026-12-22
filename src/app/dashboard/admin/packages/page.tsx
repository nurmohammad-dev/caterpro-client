import type { Metadata } from "next";
import { AdminPackagesClient } from "@/components/dashboard/AdminPackagesClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Manage Packages — CaterPro",
};

export default function AdminPackagesPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminPackagesClient />
    </RoleGuard>
  );
}