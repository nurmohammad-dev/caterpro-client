import type { Metadata } from "next";
import { EditPackageClient } from "@/components/dashboard/EditPackageClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

type EditAdminPackagePageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Edit Package — CaterPro",
};

export default async function EditAdminPackagePage({
  params,
}: EditAdminPackagePageProps) {
  const { id } = await params;

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <EditPackageClient
        packageId={id}
        backHref="/dashboard/admin/packages"
      />
    </RoleGuard>
  );
}