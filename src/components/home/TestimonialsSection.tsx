"use client";

import { useEffect, useState } from "react";
import { Quote, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { TApiListResponse, TReview, TReviewSummary } from "@/types";

export function TestimonialsSection() {
  const [reviews, setReviews] = useState<TReview[]>([]);
  const [summary, setSummary] = useState<TReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      try {
        const res = await apiFetch<
          TApiListResponse<TReview, TReviewSummary>
        >("/reviews?sort=highest&limit=3");
        if (!active) return;

        setReviews(Array.isArray(res.data) ? res.data : []);
        setSummary(res.summary ?? null);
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
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            What Our Clients Say
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Verified feedback from completed events booked through CaterPro
          </p>
        </div>

        {summary && summary.totalReviews > 0 && (
          <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-2 text-sm">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="font-bold">{summary.averageRating.toFixed(1)}</span>
            <span className="text-muted-foreground">
              ({summary.totalReviews} reviews)
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-48 animate-pulse rounded-xl border bg-muted/50"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          Client reviews will appear here after completed events are rated.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {reviews.map((review) => (
            <Card key={review._id} className="flex h-full flex-col">
              <CardContent className="flex flex-1 flex-col gap-4 p-6">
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
                  <Quote className="h-5 w-5 text-muted-foreground/40" />
                </div>

                <p className="flex-1 text-sm leading-relaxed text-foreground/90">
                  &ldquo;{review.comment}&rdquo;
                </p>

                <div className="border-t pt-3">
                  <p className="text-sm font-semibold">{review.customerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {review.packageName} &middot; {formatDate(review.createdAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}