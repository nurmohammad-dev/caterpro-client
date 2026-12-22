"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { PackageForm } from "@/components/dashboard/PackageForm";
import { buttonVariants } from "@/components/ui/button";
import { apiAuthFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TApiResponse, TPackage } from "@/types";

type EditPackageClientProps = {
  packageId: string;
  backHref?: string;
};

export function EditPackageClient({
  packageId,
  backHref = "/dashboard/manager/packages",
}: EditPackageClientProps) {
  const [pkg, setPkg] = useState<TPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadPackage = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiAuthFetch<TApiResponse<TPackage>>(
          `/packages/${encodeURIComponent(packageId)}`
        );
        if (active) setPkg(res.data);
      } catch (err) {
        if (active) {
          setPkg(null);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load package for editing."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPackage();
    return () => {
      active = false;
    };
  }, [packageId]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading package details...
        </div>
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border p-8 text-center">
        <AlertCircle className="mx-auto h-9 w-9 text-destructive" />
        <h1 className="text-lg font-bold">Cannot Edit Package</h1>
        <p className="text-sm text-muted-foreground">
          {error || "The requested catering package could not be found."}
        </p>
        <Link
          href={backHref}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-2 gap-1.5"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Packages
        </Link>
      </div>
    );
  }

  return <PackageForm mode="edit" initialPackage={pkg} backHref={backHref} />;
}