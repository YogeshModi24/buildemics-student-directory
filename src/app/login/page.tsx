import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/profile");
  const { next } = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to edit your profile card.">
      <AuthForm mode="login" next={next} />
    </AuthShell>
  );
}
