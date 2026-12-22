import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact — CaterPro",
  description:
    "Reach out to the CaterPro team for event catering questions or manager onboarding.",
};

const CONTACT_DETAILS = [
  {
    icon: MapPin,
    label: "Office",
    value: "Dhaka, Bangladesh",
  },
  {
    icon: Mail,
    label: "Email",
    value: "support@caterpro.example",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+880 1700-000000",
  },
  {
    icon: Clock,
    label: "Support Hours",
    value: "Sat – Thu, 9:00 AM – 8:00 PM",
  },
];

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Have a question about an event booking, custom package, or partnering
          with CaterPro? We&apos;d love to hear from you.
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-3">
        {/* Contact Details */}
        <div className="space-y-4">
          {CONTACT_DETAILS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label}>
                <CardContent className="flex items-start gap-3.5 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="text-sm font-semibold">{item.value}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}