"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Info,
  Star,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { BookingForm } from "@/components/packages/BookingForm";
import { PackageReviews } from "@/components/packages/PackageReviews";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiAuthFetch, apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { formatCurrency, getUserRole } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TApiResponse, TPackage } from "@/types";

type PackageDetailsClientProps = {
  packageId: string;
};

export function PackageDetailsClient({ packageId }: PackageDetailsClientProps) {
  const [pkg, setPkg] = useState<TPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState<string>("");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;

    const loadPackage = async () => {
      setLoading(true);
      setError(null);
      setFailedImages({});

      try {
        const res = await apiFetch<TApiResponse<TPackage>>(
          `/packages/${encodeURIComponent(packageId)}`
        );
        if (!active) return;
        setPkg(res.data);
      } catch (err) {
        // Retry with JWT if a manager or admin opens their own unavailable package
        if (err instanceof ApiError && err.status === 404) {
          try {
            const sessionRes = await authClient.getSession();
            const role = getUserRole(sessionRes.data?.user);
            if (
              sessionRes.data?.user &&
              (role === "manager" || role === "admin")
            ) {
              const authRes = await apiAuthFetch<TApiResponse<TPackage>>(
                `/packages/${encodeURIComponent(packageId)}`
              );
              if (!active) return;
              setPkg(authRes.data);
              return;
            }
          } catch {
            // Fall through to standard not-found message
          }
        }

        if (!active) return;
        setPkg(null);
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load package details."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPackage();
    return () => {
      active = false;
    };
  }, [packageId]);

  const galleryImages = useMemo(() => {
    if (!pkg) return [];
    const rawList = [pkg.image, ...(Array.isArray(pkg.images) ? pkg.images : [])];
    return Array.from(
      new Set(rawList.map((url) => url?.trim()).filter(Boolean) as string[])
    );
  }, [pkg]);

  useEffect(() => {
    setSelectedImage(galleryImages[0] ?? "");
  }, [galleryImages]);

  const markImageFailed = (url: string) => {
    setFailedImages((prev) => ({ ...prev, [url]: true }));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-6 w-36 animate-pulse rounded bg-muted" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="aspect-[16/9] animate-pulse rounded-xl bg-muted" />
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-24 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-[460px] animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border p-8">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <h1 className="text-xl font-bold">Package Not Available</h1>
          <p className="text-sm text-muted-foreground">
            {error || "The requested catering package could not be found."}
          </p>
          <Link
            href="/packages"
            className={cn(
              buttonVariants({ variant: "default" }),
              "mt-2 gap-1.5"
            )}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Packages
          </Link>
        </div>
      </div>
    );
  }

  const activeImage =
    selectedImage && !failedImages[selectedImage] ? selectedImage : "";

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      {/* Back Link */}
      <Link
        href="/packages"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all packages
      </Link>

      {/* Main Content Grid */}
      <div className="grid items-start gap-8 lg:grid-cols-3">
        {/* Left: Images, Overview & Menu */}
        <div className="space-y-8 lg:col-span-2">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border bg-muted">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={pkg.name}
                  onError={() => markImageFailed(activeImage)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-muted">
                  <UtensilsCrossed className="h-14 w-14 text-muted-foreground/50" />
                </div>
              )}

              <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                {pkg.categoryName && (
                  <Badge className="bg-background/90 text-foreground backdrop-blur hover:bg-background/90">
                    {pkg.categoryName}
                  </Badge>
                )}
                {pkg.isFeatured && (
                  <Badge className="gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    Featured
                  </Badge>
                )}
                {!pkg.isAvailable && (
                  <Badge variant="destructive">Unavailable</Badge>
                )}
              </div>
            </div>

            {galleryImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {galleryImages.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(url)}
                    className={cn(
                      "h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-muted transition-opacity",
                      selectedImage === url
                        ? "border-primary opacity-100"
                        : "border-transparent opacity-70 hover:opacity-100"
                    )}
                    aria-label={`View image ${idx + 1}`}
                  >
                    {!failedImages[url] ? (
                      <img
                        src={url}
                        alt={`${pkg.name} thumbnail ${idx + 1}`}
                        onError={() => markImageFailed(url)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <UtensilsCrossed className="h-4 w-4 text-muted-foreground/50" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Key Stats */}
          <div className="space-y-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {pkg.name}
              </h1>
              {pkg.businessName && (
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>Served by {pkg.businessName}</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border bg-muted/30 p-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Price per Person</p>
                <p className="text-lg font-bold text-primary">
                  {formatCurrency(pkg.pricePerPerson)}
                </p>
              </div>
              <div className="border-l pl-4">
                <p className="text-xs text-muted-foreground">Minimum Guests</p>
                <p className="flex items-center gap-1.5 text-lg font-bold">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  {pkg.minGuests}
                </p>
              </div>
              <div className="border-l pl-4">
                <p className="text-xs text-muted-foreground">Menu Items</p>
                <p className="text-lg font-bold">
                  {Array.isArray(pkg.menuItems) ? pkg.menuItems.length : 0}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-semibold">About This Package</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                {pkg.description}
              </p>
            </div>
          </div>

          {/* Included Menu Items */}
          <div className="space-y-4 border-t pt-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Included Menu Items
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every item listed below is included in the per-person package
                price
              </p>
            </div>

            {Array.isArray(pkg.menuItems) && pkg.menuItems.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {pkg.menuItems.map((item, idx) => (
                  <Card key={item.id || `${item.name}-${idx}`}>
                    <CardContent className="flex gap-3.5 p-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {item.image && !failedImages[item.image] ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={() => markImageFailed(item.image)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UtensilsCrossed className="h-6 w-6 text-muted-foreground/50" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-semibold">{item.name}</h3>
                          {item.category && (
                            <Badge variant="secondary" className="text-[10px]">
                              {item.category}
                            </Badge>
                          )}
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No individual menu items listed.
              </p>
            )}
          </div>

          {/* Additional Information */}
          {pkg.additionalInfo && (
            <div className="space-y-2 rounded-xl border bg-muted/20 p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Info className="h-4 w-4 text-primary" />
                Additional Information
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {pkg.additionalInfo}
              </p>
            </div>
          )}
        </div>

        {/* Right: Sticky Booking Form */}
        <div className="lg:sticky lg:top-24">
          <BookingForm pkg={pkg} />
        </div>
      </div>

      {/* Reviews */}
      <PackageReviews packageId={pkg._id} />
    </div>
  );
}