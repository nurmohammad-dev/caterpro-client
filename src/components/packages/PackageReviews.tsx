"use client";

import { useEffect, useState } from "react";
import { Quote, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { TApiListResponse, TReview, TReviewSummary } from "@/types";

type PackageReviewsProps = {
  packageId: string;
};

export function PackageReviews({ packageId }: PackageReviewsProps) {
  const [reviews, setReviews] = useState<TReview[]>([]);
  const [summary, setSummary] = useState<TReviewSummary>({
    averageRating: 0,
    totalReviews: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      setLoading(true);
      try {
        const res = await apiFetch<TApiListResponse<TReview, TReviewSummary>>(
          `/reviews?packageId=${encodeURIComponent(packageId)}&sort=latest&limit=20`
        );
        if (!active) return;

        setReviews(Array.isArray(res.data) ? res.data : []);
        setSummary(
          res.summary ?? {
            averageRating: 0,
            totalReviews: Array.isArray(res.data) ? res.data.length : 0,
          }
        );
      } catch {
        if (active) setReviews([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReviews();
    return () => {
      active = false;
    };
  }, [packageId]);

  return (
    <section className="space-y-6 border-t pt-10">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Customer Reviews</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Feedback from clients who completed this catering package
          </p>
        </div>

        {summary.totalReviews > 0 && (
          <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-2 text-sm">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="font-bold">
              {summary.averageRating.toFixed(1)}
            </span>
            <span className="text-muted-foreground">
              ({summary.totalReviews}{" "}
              {summary.totalReviews === 1 ? "review" : "reviews"})
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-xl border bg-muted/40"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No reviews yet for this package. Reviews can be submitted after an
          event is completed.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <Card key={review._id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={
                          i < review.rating
                            ? "h-4 w-4 fill-amber-400 text-amber-400"
                            : "h-4 w-4 text-muted-foreground/30"
                        }
                      />
                    ))}
                  </div>
                  <Quote className="h-4 w-4 text-muted-foreground/40" />
                </div>

                <p className="text-sm leading-relaxed text-foreground/90">
                  &ldquo;{review.comment}&rdquo;
                </p>

                <div className="flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {review.customerName}
                  </span>
                  <span>{formatDate(review.createdAt)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}