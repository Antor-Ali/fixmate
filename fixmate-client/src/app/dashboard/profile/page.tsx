import type { Metadata } from "next";
import { ProfileForm } from "@/components/dashboard/profile-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile settings",
  description: "Update your FixMate profile details and contact information.",
};

export default function ProfilePage() {
  return <ProfileForm />;
}
