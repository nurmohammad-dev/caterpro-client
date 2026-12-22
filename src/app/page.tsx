import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  CreditCard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FeaturedPackages } from "@/components/home/FeaturedPackages";
import { HomeCategories } from "@/components/home/HomeCategories";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    icon: ChefHat,
    title: "1. Choose a Package",
    description:
      "Filter curated catering packages by event type, guest count, and per-person budget.",
  },
  {
    icon: CalendarCheck,
    title: "2. Book & Track Progress",
    description:
      "Submit your event details and track every stage from Pending to Preparation and Completion.",
  },
  {
    icon: CreditCard,
    title: "3. Pay Securely & Review",
    description:
      "Complete payment smoothly online via Stripe after service delivery and share your feedback.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/5 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Modern Catering &amp; Event Booking
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Effortless Catering for Every{" "}
              <span className="text-primary">Memorable Event</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Compare transparent per-person catering packages for weddings,
              corporate meetings, birthdays, and private gatherings—all in one
              seamless booking platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/packages"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 px-6"
                )}
              >
                Browse Packages
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "px-6"
                )}
              >
                Get Started Free
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Verified Catering Managers
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-primary" />
                Real-Time Booking Status
              </span>
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-primary" />
                Secure Stripe Checkout
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <HomeCategories />

      {/* Featured / Popular Packages */}
      <FeaturedPackages />

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            How CaterPro Works
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            From picking a menu to final event completion in three simple steps
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="bg-muted/20">
                <CardContent className="space-y-3 p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <div className="border-t bg-muted/20">
        <TestimonialsSection />
      </div>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Ready to Plan Your Next Event?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/85 sm:text-base">
            Explore packages with instant guest cost estimates and book your
            preferred catering date in minutes.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/packages"
              className={cn(
                buttonVariants({ variant: "secondary", size: "lg" }),
                "gap-2"
              )}
            >
              Explore Packages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}