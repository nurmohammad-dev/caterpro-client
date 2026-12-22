import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  TBookingPaymentStatus,
  TBookingStatus,
  TPaymentStatus,
} from "@/types";

const BOOKING_STATUS_STYLES: Record<TBookingStatus, string> = {
  Pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Confirmed:
    "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  Preparation:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  "In Progress":
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  Completed:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Rejected:
    "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  Cancelled:
    "border-muted-foreground/30 bg-muted text-muted-foreground",
};

const PAYMENT_STATUS_STYLES: Record<TBookingPaymentStatus, string> = {
  Unpaid:
    "border-muted-foreground/30 bg-muted text-muted-foreground",
  Pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Paid:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Failed:
    "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  Refunded:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

export function BookingStatusBadge({ status }: { status: TBookingStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", BOOKING_STATUS_STYLES[status])}
    >
      {status}
    </Badge>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status: TBookingPaymentStatus | TPaymentStatus;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", PAYMENT_STATUS_STYLES[status])}
    >
      {status}
    </Badge>
  );
}