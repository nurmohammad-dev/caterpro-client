import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register — CaterPro",
};

export default function RegisterPage() {
  return (
    <section className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-4 py-12">
      <RegisterForm />
    </section>
  );
}