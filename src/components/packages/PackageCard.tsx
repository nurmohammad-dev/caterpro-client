"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, Star, Users, UtensilsCrossed } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TPackage } from "@/types";

type PackageCardProps = {
  pkg: TPackage;
};

export function PackageCard({ pkg }: PackageCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const hasValidImage = Boolean(pkg.image && !imageFailed);

  return (
    <Card className="group flex h-full flex-col overflow-hidden pt-0 transition-shadow hover:shadow-md">
      {/* Package Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {hasValidImage ? (
          <img
            src={pkg.image}
            alt={pkg.name}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/10 to-muted">
            <UtensilsCrossed className="h-10 w-10 text-muted-foreground/60" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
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
        </div>
      </div>

      <CardHeader className="space-y-1.5 pb-2">
        <h3 className="line-clamp-1 text-lg font-semibold leading-snug">
          {pkg.name}
        </h3>
        {pkg.businessName && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{pkg.businessName}</span>
          </p>
        )}
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pb-4">
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {pkg.description}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
          <div>
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(pkg.pricePerPerson)}
            </span>
            <span className="text-xs text-muted-foreground"> / person</span>
          </div>

          <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            Min {pkg.minGuests} guests
          </span>
        </div>
      </CardContent>

      <CardFooter className="pt-0">
        <Link
          href={`/packages/${pkg._id}`}
          className={cn(
            buttonVariants({ variant: "default" }),
            "w-full justify-between"
          )}
        >
          View Details
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}