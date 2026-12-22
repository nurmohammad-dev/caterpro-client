import type { Metadata } from "next";
import { ManagerPackagesClient } from "@/components/dashboard/ManagerPackagesClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "My Packages — CaterPro",
};

export default function ManagerPackagesPage() {
  return (
    <RoleGuard allowedRoles={["manager"]}>
      <ManagerPackagesClient />
    </RoleGuard>
  );
}