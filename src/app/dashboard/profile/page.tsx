import type { Metadata } from "next";
import { ProfileClient } from "@/components/dashboard/ProfileClient";

export const metadata: Metadata = {
  title: "My Profile — CaterPro",
};

export default function ProfilePage() {
  return <ProfileClient />;
}