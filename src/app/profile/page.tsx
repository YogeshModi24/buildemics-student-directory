import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { draftFromProfile, toPublic } from "@/lib/profile";
import { aiConfigured } from "@/lib/ai";
import { ProfileStudio } from "@/components/profile-studio";

export const metadata: Metadata = { title: "My profile", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new Error("Profile missing for this account");

  return (
    <ProfileStudio
      accountEmail={user.email}
      aiReady={aiConfigured()}
      initial={{
        draft: draftFromProfile(profile),
        slug: profile.slug,
        consent: profile.consent,
        published: profile.published,
        everPublished: Boolean(profile.publishedAt),
        featured: profile.featured,
        programme: profile.programme,
        aiNotes: profile.aiNotes,
        aiGeneratedAt: profile.aiGeneratedAt?.toISOString() ?? null,
        sourceFiles: profile.sourceFiles,
        privacy: {
          showSchool: profile.showSchool,
          showGrade: profile.showGrade,
          showLocation: profile.showLocation,
          showEmail: profile.showEmail,
        },
        updatedAt: toPublic(profile).updatedAt.toISOString(),
      }}
    />
  );
}
