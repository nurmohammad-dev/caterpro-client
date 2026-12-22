import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  CreditCard,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Us — CaterPro",
  description:
    "Learn how CaterPro simplifies catering discovery, transparent event pricing, and booking management.",
};

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Transparent Pricing",
    description:
      "Every catering package displays clear per-person pricing and minimum guest requirements with server-verified totals.",
  },
  {
    icon: CalendarCheck,
    title: "Real-Time Status Tracking",
    description:
      "Follow every booking smoothly through Pending, Confirmed, Preparation, In Progress, and Completed stages.",
  },
  {
    icon: CreditCard,
    title: "Post-Event Online Payment",
    description:
      "Pay securely via Stripe after your event is completed and receive instant verification inside your dashboard.",
  },
  {
    icon: ChefHat,
    title: "Dedicated Manager Tools",
    description:
      "Catering managers control their own menus, incoming event requests, and revenue analytics from one workspace.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="mx-auto max-w-3xl space-y-4 text-center">
        <Badge variant="secondary" className="gap-1.5 px-3 py-1">
          <UtensilsCrossed className="h-3.5 w-3.5 text-primary" />
          About CaterPro
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
          Making Event Catering Clear, Reliable, and Stress-Free
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          CaterPro connects event hosts with catering managers through a single
          platform—replacing endless phone calls and unclear quotes with curated
          packages, live guest estimates, and structured booking tracking.
        </p>
      </section>

      {/* Highlights Grid */}
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="h-full">
              <CardContent className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold">{item.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {/* Who We Serve */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card className="bg-muted/20">
          <CardContent className="space-y-3 p-8">
            <Users className="h-7 w-7 text-primary" />
            <h2 className="text-xl font-bold">For Event Hosts &amp; Customers</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Whether planning a wedding reception, corporate conference,
              birthday celebration, or private family dinner, browse menus by
              category and budget, submit your venue and guest details in
              minutes, and track service progress right up to completion.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-muted/20">
          <CardContent className="space-y-3 p-8">
            <ChefHat className="h-7 w-7 text-primary" />
            <h2 className="text-xl font-bold">For Catering Teams</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Publish custom multi-item packages, manage availability, respond
              to booking requests, update event preparation milestones, and
              review earnings trends from a dedicated role-based dashboard.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border bg-muted/40 px-6 py-12 text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">
          Start Exploring Menus Today
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
          Compare packages side by side and estimate your total catering cost
          instantly.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/packages"
            className={cn(buttonVariants({ size: "lg" }), "gap-2")}
          >
            Browse Packages
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/contact"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}