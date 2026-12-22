import Link from "next/link";
import { Mail, MapPin, Phone, UtensilsCrossed } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Summary */}
          <div className="space-y-3">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold tracking-tight"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <UtensilsCrossed className="h-4 w-4" />
              </span>
              <span className="text-lg">CaterPro</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Modern catering booking and event service management for weddings,
              corporate gatherings, birthdays, and private celebrations.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Quick Links</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-foreground">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/packages" className="hover:text-foreground">
                  Browse Packages
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-foreground">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-foreground">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Event Categories */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Events We Serve</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/packages?category=Wedding"
                  className="hover:text-foreground"
                >
                  Weddings &amp; Receptions
                </Link>
              </li>
              <li>
                <Link
                  href="/packages?category=Corporate"
                  className="hover:text-foreground"
                >
                  Corporate Events
                </Link>
              </li>
              <li>
                <Link
                  href="/packages?category=Birthday"
                  className="hover:text-foreground"
                >
                  Birthday Parties
                </Link>
              </li>
              <li>
                <Link
                  href="/packages?category=Social"
                  className="hover:text-foreground"
                >
                  Private Gatherings
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Contact</h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Dhaka, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <span>support@caterpro.example</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <span>+880 1700-000000</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} CaterPro. All rights reserved.</p>
          <p>Seamless catering bookings with real-time order tracking.</p>
        </div>
      </div>
    </footer>
  );
}