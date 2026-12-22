"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogIn,
  RefreshCw,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiAuthFetch } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { formatCurrency, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TApiResponse, TPayment } from "@/types";

export function PaymentSuccessClient() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() || "";
  const { data: session, isPending: authPending } = useSession();

  const [payment, setPayment] = useState<TPayment | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const verifiedSessionRef = useRef<string | null>(null);

  const verifyPayment = useCallback(async (id: string) => {
    setVerifying(true);
    setError(null);

    try {
      const res = await apiAuthFetch<TApiResponse<TPayment>>(
        "/payments/verify",
        {
          method: "POST",
          body: JSON.stringify({ sessionId: id }),
        }
      );
      setPayment(res.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not verify your payment. Please contact support."
      );
    } finally {
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (authPending || !session?.user) return;
    if (!sessionId || !sessionId.startsWith("cs_")) {
      setError("Invalid or missing Stripe session ID.");
      return;
    }
    if (verifiedSessionRef.current === sessionId) return;

    verifiedSessionRef.current = sessionId;
    verifyPayment(sessionId);
  }, [authPending, session, sessionId, verifyPayment]);

  if (authPending || verifying) {
    return (
      <Card className="w-full max-w-md text-center">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <h1 className="text-xl font-bold">Verifying Your Payment</h1>
          <p className="text-sm text-muted-foreground">
            Please wait while we confirm your Stripe transaction securely...
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!session?.user) {
    const callbackUrl = sessionId
      ? `/payment/success?session_id=${encodeURIComponent(sessionId)}`
      : "/dashboard/customer";
    return (
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-2">
          <CardTitle>Sign In to Verify Payment</CardTitle>
          <CardDescription>
            Please sign in with the account used for this booking to complete
            verification.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            className={cn(buttonVariants({ variant: "default" }), "gap-2")}
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (error || !payment) {
    return (
      <Card className="w-full max-w-md border-destructive/30 text-center">
        <CardHeader className="space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <CardTitle>Verification Failed</CardTitle>
          <CardDescription>
            {error || "We could not confirm this payment record."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-2">
          {sessionId && sessionId.startsWith("cs_") && (
            <Button
              type="button"
              variant="outline"
              onClick={() => verifyPayment(sessionId)}
              className="gap-1.5"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Verification
            </Button>
          )}
          <Link
            href="/dashboard/customer"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            Go to Dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md border-emerald-500/30 shadow-sm">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Payment Successful!</CardTitle>
        <CardDescription>
          Your payment has been verified and recorded in CaterPro.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="space-y-2.5 rounded-lg border bg-muted/30 p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Transaction ID</span>
            <span className="truncate font-mono text-xs font-medium">
              {payment.transactionId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Package</span>
            <span className="truncate font-medium">{payment.packageName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Amount Paid</span>
            <span className="font-bold text-primary">
              {formatCurrency(payment.amount, payment.currency)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Paid On</span>
            <span>{formatDate(payment.paidAt || payment.updatedAt)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            href="/dashboard/customer?tab=payments"
            className={cn(buttonVariants({ variant: "default" }), "w-full")}
          >
            View Payment History
          </Link>
          <Link
            href="/dashboard/customer"
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            Back to Bookings
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}