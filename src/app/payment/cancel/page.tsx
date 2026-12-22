import type { Metadata } from "next";
import Link from "next/link";
import { XCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Payment Cancelled — CaterPro",
};

export default function PaymentCancelPage() {
  return (
    <section className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md border-amber-500/30 text-center">
        <CardHeader className="space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
            <XCircle className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Payment Cancelled</CardTitle>
          <CardDescription>
            No payment was charged. You can complete your payment anytime from
            your customer dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Link
            href="/dashboard/customer"
            className={cn(buttonVariants({ variant: "default" }), "w-full")}
          >
            Return to My Bookings
          </Link>
          <Link
            href="/packages"
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            Browse Packages
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}