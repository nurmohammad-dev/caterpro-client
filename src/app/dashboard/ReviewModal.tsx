"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { apiAuthFetch } from "@/lib/api";
import type { TApiResponse, TBooking, TReview } from "@/types";

type ReviewModalProps = {
  booking: TBooking;
  onClose: () => void;
  onSubmitted: (review: TReview) => void;
};

export function ReviewModal({
  booking,
  onClose,
  onSubmitted,
}: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setError("Please share a short comment about your experience.");
      return;
    }

    if (trimmedComment.length > 1000) {
      setError("Comment cannot exceed 1000 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiAuthFetch<TApiResponse<TReview>>("/reviews", {
        method: "POST",
        body: JSON.stringify({
          bookingId: booking._id,
          rating,
          comment: trimmedComment,
        }),
      });
      onSubmitted(res.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit your review. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeRating = hoveredRating ?? rating;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <Card
        className="w-full max-w-md shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <CardHeader className="relative space-y-1 pr-10">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close review modal"
            className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
          <CardTitle id="review-modal-title">Leave a Review</CardTitle>
          <CardDescription>
            Share feedback for{" "}
            <strong className="text-foreground">
              {booking.packageSnapshot?.name || "this catering package"}
            </strong>
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label>Rating</Label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={isSubmitting}
                    onMouseEnter={() => setHoveredRating(value)}
                    onMouseLeave={() => setHoveredRating(null)}
                    onClick={() => setRating(value)}
                    aria-label={`Rate ${value} out of 5 stars`}
                    className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Star
                      className={
                        value <= activeRating
                          ? "h-7 w-7 fill-amber-400 text-amber-400"
                          : "h-7 w-7 text-muted-foreground/30"
                      }
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-medium text-muted-foreground">
                  {rating}/5
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="review-comment">Your Comment</Label>
                <span className="text-xs text-muted-foreground">
                  {comment.length}/1000
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                maxLength={1000}
                placeholder="How was the food quality, presentation, and service?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={isSubmitting}
                required
                className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
              />
            </div>
          </CardContent>

          <CardFooter className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Review"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}