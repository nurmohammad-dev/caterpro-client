import type { Metadata } from "next";
import { AdminOversightClient } from "@/components/dashboard/AdminOversightClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Bookings & Oversight — CaterPro",
};

export default function AdminOversightPage() {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AdminOversightClient />
    </RoleGuard>
  );
}