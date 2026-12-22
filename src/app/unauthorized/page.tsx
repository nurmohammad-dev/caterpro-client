import Link from "next/link";
import type { Metadata } from "next";
import { Home, LogIn, ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Access Denied — CaterPro",
};

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        You do not have permission to view this page. Please sign in with an
        authorized account or return to the homepage.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={cn(buttonVariants({ size: "default" }), "gap-2")}>
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
        >
          <LogIn className="h-4 w-4" />
          Switch Account
        </Link>
      </div>
    </div>
  );
}