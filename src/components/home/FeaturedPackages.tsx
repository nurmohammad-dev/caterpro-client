"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import { buttonVariants } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { TApiListResponse, TPackage } from "@/types";

export function FeaturedPackages() {
  const [packages, setPackages] = useState<TPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showingLatest, setShowingLatest] = useState(false);

  useEffect(() => {
    let active = true;

    const loadPackages = async () => {
      try {
        const featuredRes = await apiFetch<TApiListResponse<TPackage>>(
          "/packages?featured=true&limit=6"
        );
        if (!active) return;

        if (Array.isArray(featuredRes.data) && featuredRes.data.length > 0) {
          setPackages(featuredRes.data);
          setShowingLatest(false);
          return;
        }

        // Fall back to latest available packages if none are marked featured yet
        const latestRes = await apiFetch<TApiListResponse<TPackage>>(
          "/packages?limit=6&sort=newest"
        );
        if (!active) return;

        setPackages(Array.isArray(latestRes.data) ? latestRes.data : []);
        setShowingLatest(true);
      } catch {
        if (active) setPackages([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPackages();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {showingLatest ? "Popular Catering Packages" : "Featured Packages"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Handpicked menus with transparent per-person pricing
            </p>
          </div>
          <Link
            href="/packages"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-fit gap-1.5"
            )}
          >
            Explore all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[380px] animate-pulse rounded-xl border bg-background"
              />
            ))}
          </div>
        ) : packages.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-background p-10 text-center text-sm text-muted-foreground">
            No catering packages are available yet. Please check back soon.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}