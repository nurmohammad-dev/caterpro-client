import type { Metadata } from "next";
import { EditPackageClient } from "@/components/dashboard/EditPackageClient";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

type EditManagerPackagePageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Edit Package — CaterPro",
};

export default async function EditManagerPackagePage({
  params,
}: EditManagerPackagePageProps) {
  const { id } = await params;

  return (
    <RoleGuard allowedRoles={["manager"]}>
      <EditPackageClient
        packageId={id}
        backHref="/dashboard/manager/packages"
      />
    </RoleGuard>
  );
}