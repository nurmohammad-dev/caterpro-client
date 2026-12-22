import Link from "next/link";
import { FileQuestion, Home, UtensilsCrossed } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FileQuestion className="h-8 w-8" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight">404</h1>
      <p className="mt-2 text-lg font-medium">Page not found</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        The page you are looking for might have been removed, had its name
        changed, or is temporarily unavailable.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={cn(buttonVariants({ size: "default" }), "gap-2")}>
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
        <Link
          href="/packages"
          className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
        >
          <UtensilsCrossed className="h-4 w-4" />
          Browse Packages
        </Link>
      </div>
    </div>
  );
}