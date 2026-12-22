import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login — CaterPro",
};

export default function LoginPage() {
  return (
    <section className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <Suspense
        fallback={
          <div className="h-[420px] w-full max-w-md animate-pulse rounded-xl border bg-muted/40" />
        }
      >
        <LoginForm />
      </Suspense>
    </section>
  );
}