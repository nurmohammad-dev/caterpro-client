import type { Metadata } from "next";
import { PackageDetailsClient } from "@/components/packages/PackageDetailsClient";

type PackageDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Package Details — CaterPro",
  description:
    "View menu items, per-person pricing, verified reviews, and submit a catering booking request.",
};

export default async function PackageDetailsPage({
  params,
}: PackageDetailsPageProps) {
  const { id } = await params;
  return <PackageDetailsClient packageId={id} />;
}