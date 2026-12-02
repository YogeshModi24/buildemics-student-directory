import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Create your profile", robots: { index: false } };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/profile");
  return (
    <AuthShell title="Create your profile" subtitle="Free for every student. Nothing is public until you choose.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
