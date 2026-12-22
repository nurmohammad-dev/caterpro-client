import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentSuccessClient } from "@/components/payment/PaymentSuccessClient";

export const metadata: Metadata = {
  title: "Payment Verification — CaterPro",
};

export default function PaymentSuccessPage() {
  return (
    <section className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Suspense
        fallback={
          <div className="h-72 w-full max-w-md animate-pulse rounded-xl border bg-muted/40" />
        }
      >
        <PaymentSuccessClient />
      </Suspense>
    </section>
  );
}