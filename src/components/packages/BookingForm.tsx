"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  LogIn,
  MapPin,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiAuthFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency, getDashboardPath, getUserRole } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TApiResponse, TBooking, TPackage } from "@/types";

type BookingFormProps = {
  pkg: TPackage;
};

const EVENT_TYPE_SUGGESTIONS = [
  "Wedding",
  "Corporate",
  "Birthday",
  "Anniversary",
  "Social Gathering",
];

const getLocalTodayIso = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function BookingForm({ pkg }: BookingFormProps) {
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const role = getUserRole(user);

  const [minDate, setMinDate] = useState("");
  const [eventType, setEventType] = useState(pkg.categoryName || "Wedding");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [guestCountInput, setGuestCountInput] = useState(String(pkg.minGuests));
  const [specialInstructions, setSpecialInstructions] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<TBooking | null>(null);

  // Set local date client-side to avoid SSR/client timezone hydration mismatches
  useEffect(() => {
    setMinDate(getLocalTodayIso());
  }, []);

  const parsedGuests = Number(guestCountInput);
  const isValidGuestNumber =
    guestCountInput.trim() !== "" &&
    Number.isInteger(parsedGuests) &&
    parsedGuests > 0;
  const meetsMinGuests = isValidGuestNumber && parsedGuests >= pkg.minGuests;
  const estimatedTotal = isValidGuestNumber
    ? pkg.pricePerPerson * parsedGuests
    : 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedEventType = eventType.trim();
    const trimmedLocation = location.trim();

    if (!trimmedEventType) {
      setError("Please specify your event type.");
      return;
    }

    if (!eventDate) {
      setError("Please select an event date.");
      return;
    }

    if (minDate && eventDate < minDate) {
      setError("Event date cannot be in the past.");
      return;
    }

    if (!trimmedLocation) {
      setError("Please provide the event venue or full address.");
      return;
    }

    if (!meetsMinGuests) {
      setError(`Guest count must be a whole number of at least ${pkg.minGuests}.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiAuthFetch<TApiResponse<TBooking>>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          packageId: pkg._id,
          eventType: trimmedEventType,
          eventDate,
          location: trimmedLocation,
          guestCount: parsedGuests,
          specialInstructions: specialInstructions.trim(),
        }),
      });

      setCreatedBooking(res.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Your session has expired. Please sign in again to submit a booking.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Could not submit your booking request. Please try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success confirmation after booking creation
  if (createdBooking) {
    return (
      <Card className="border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Booking Request Sent!</CardTitle>
          <CardDescription>
            Your request is currently{" "}
            <strong className="text-foreground">
              {createdBooking.bookingStatus}
            </strong>{" "}
            for manager approval.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 rounded-lg border bg-background p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Package</span>
              <span className="truncate font-medium">
                {createdBooking.packageSnapshot?.name || pkg.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Guests</span>
              <span className="font-medium">{createdBooking.guestCount}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t pt-2">
              <span className="text-muted-foreground">Verified Total</span>
              <span className="text-base font-bold text-primary">
                {formatCurrency(createdBooking.totalAmount)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/dashboard/customer"
              className={cn(buttonVariants({ variant: "default" }), "w-full")}
            >
              Go to My Dashboard
            </Link>
            <Link
              href="/packages"
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Browse More Packages
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl">Book This Package</CardTitle>
        <CardDescription>
          {formatCurrency(pkg.pricePerPerson)} per person &middot; Minimum{" "}
          {pkg.minGuests} guests
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Live Cost Estimator (visible to everyone) */}
        <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
          <div className="space-y-1.5">
            <Label htmlFor="booking-guests" className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
              Number of Guests
            </Label>
            <Input
              id="booking-guests"
              type="number"
              min={pkg.minGuests}
              step={1}
              value={guestCountInput}
              onChange={(e) => setGuestCountInput(e.target.value)}
              disabled={isSubmitting || !pkg.isAvailable}
            />
            {guestCountInput.trim() !== "" && !meetsMinGuests && (
              <p className="text-xs text-destructive">
                Minimum {pkg.minGuests} whole guests required.
              </p>
            )}
          </div>

          <div className="space-y-1 border-t pt-3 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>
                {formatCurrency(pkg.pricePerPerson)} &times;{" "}
                {isValidGuestNumber ? parsedGuests : 0} guests
              </span>
              <span>{formatCurrency(estimatedTotal)}</span>
            </div>
            <div className="flex items-center justify-between pt-1 text-base font-bold">
              <span>Estimated Total</span>
              <span className="text-primary">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Final payable amount is automatically verified on the server.
            </p>
          </div>
        </div>

        {/* Package Unavailable Notice */}
        {!pkg.isAvailable ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-50 p-3.5 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This package is currently marked unavailable and cannot accept new
              bookings.
            </span>
          </div>
        ) : isPending ? (
          <div className="h-28 animate-pulse rounded-lg bg-muted/60" />
        ) : !user ? (
          <div className="space-y-3 rounded-lg border border-dashed p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Sign in with your customer account to submit a booking request.
            </p>
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(`/packages/${pkg._id}`)}`}
              className={cn(
                buttonVariants({ variant: "default" }),
                "w-full gap-2"
              )}
            >
              <LogIn className="h-4 w-4" />
              Login to Book
            </Link>
            <p className="text-xs text-muted-foreground">
              New here?{" "}
              <Link
                href="/register"
                className="font-medium text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        ) : role !== "customer" ? (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-4 text-sm">
            <div className="flex items-start gap-2 text-muted-foreground">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                You are signed in as{" "}
                <strong className="text-foreground">{role}</strong>. Only
                customer accounts can place new bookings.
              </span>
            </div>
            <Link
              href={getDashboardPath(role)}
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="booking-event-type">Event Type</Label>
              <Input
                id="booking-event-type"
                type="text"
                list="event-type-options"
                placeholder="e.g. Wedding Reception"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                disabled={isSubmitting}
                required
              />
              <datalist id="event-type-options">
                {EVENT_TYPE_SUGGESTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-date" className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Event Date
              </Label>
              <Input
                id="booking-date"
                type="date"
                min={minDate || undefined}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="booking-location"
                className="flex items-center gap-1.5"
              >
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Event Location / Venue
              </Label>
              <Input
                id="booking-location"
                type="text"
                placeholder="Convention center name & area"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-instructions">
                Special Instructions (Optional)
              </Label>
              <textarea
                id="booking-instructions"
                rows={3}
                placeholder="Dietary preferences, serving time, or setup notes..."
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                disabled={isSubmitting}
                className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting Request...
                </>
              ) : (
                "Submit Booking Request"
              )}
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              No payment is charged now. You pay online after the event is
              completed.
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}