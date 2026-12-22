import { Suspense } from "react";
import type { Metadata } from "next";
import { PackagesCatalog } from "@/components/packages/PackagesCatalog";

export const metadata: Metadata = {
  title: "Catering Packages — CaterPro",
  description:
    "Browse and filter catering packages by event category, price per person, and menu details.",
};

export default function PackagesPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Catering Packages
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Discover menus crafted by verified catering teams with transparent
          pricing per guest.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-40 animate-pulse rounded-xl border bg-muted/40" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[380px] animate-pulse rounded-xl border bg-muted/40"
                />
              ))}
            </div>
          </div>
        }
      >
        <PackagesCatalog />
      </Suspense>
    </section>
  );
}