import type { Metadata } from "next";
import { PackageForm } from "@/components/dashboard/PackageForm";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export const metadata: Metadata = {
  title: "Create Package — CaterPro",
};

export default function NewManagerPackagePage() {
  return (
    <RoleGuard allowedRoles={["manager"]}>
      <PackageForm mode="create" backHref="/dashboard/manager/packages" />
    </RoleGuard>
  );
}