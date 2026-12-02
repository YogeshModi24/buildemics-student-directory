"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { embed } from "@/lib/ai";
import { PrivacySettings, ProfileDraft, cleanUrl, profileText, toPublic } from "@/lib/profile";
import { uniqueSlug } from "@/lib/slug";

type Result = { ok: true; slug?: string } | { ok: false; error: string };

async function myProfile() {
  const user = await requireUser();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new Error("Profile not found");
  return profile;
}

function revalidatePublic(slug?: string) {
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  if (slug) revalidatePath(`/students/${slug}`);
}

/** Recompute the semantic-search vector from the PUBLIC text only (hidden fields never embedded). */
async function refreshEmbedding(profileId: string) {
  const p = await db.profile.findUnique({ where: { id: profileId } });
  if (!p) return;
  const vec = await embed(profileText(toPublic(p)), "RETRIEVAL_DOCUMENT");
  if (vec) await db.profile.update({ where: { id: profileId }, data: { embedding: vec } });
}

export async function setConsent(consent: boolean): Promise<Result> {
  const p = await myProfile();
  await db.profile.update({
    where: { id: p.id },
    data: { consent, consentAt: consent ? new Date() : null },
  });
  revalidatePath("/profile");
  revalidatePublic(p.slug);
  return { ok: true };
}

export async function saveDraft(input: unknown): Promise<Result> {
  const parsed = ProfileDraft.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `Please check ${issue?.path.join(".") || "the form"}: ${issue?.message}` };
  }
  const d = parsed.data;
  const p = await myProfile();
  await db.profile.update({
    where: { id: p.id },
    data: {
      ...d,
      projects: d.projects.map((x) => ({ ...x, url: cleanUrl(x.url) })),
      links: d.links.map((l) => ({ ...l, url: cleanUrl(l.url) })).filter((l) => l.url),
    },
  });
  if (p.published) await refreshEmbedding(p.id);
  revalidatePath("/profile");
  revalidatePublic(p.slug);
  return { ok: true };
}

export async function savePrivacy(input: unknown): Promise<Result> {
  const parsed = PrivacySettings.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid privacy settings" };
  const p = await myProfile();
  await db.profile.update({ where: { id: p.id }, data: parsed.data });
  if (p.published) await refreshEmbedding(p.id);
  revalidatePath("/profile");
  revalidatePublic(p.slug);
  return { ok: true };
}

export async function publish(): Promise<Result> {
  const p = await myProfile();
  if (!p.consent) return { ok: false, error: "Turn on directory consent first." };
  if (!p.name.trim() || !p.headline.trim()) {
    return { ok: false, error: "Add at least your name and a headline before publishing." };
  }
  // The URL is fixed from the name the first time a profile goes public, so links never break later.
  const slug = p.publishedAt ? p.slug : await uniqueSlug(p.name, p.id);
  await db.profile.update({
    where: { id: p.id },
    data: { published: true, publishedAt: p.publishedAt ?? new Date(), slug },
  });
  await refreshEmbedding(p.id);
  revalidatePath("/profile");
  revalidatePublic(slug);
  return { ok: true, slug };
}

export async function unpublish(): Promise<Result> {
  const p = await myProfile();
  await db.profile.update({ where: { id: p.id }, data: { published: false } });
  revalidatePath("/profile");
  revalidatePublic(p.slug);
  return { ok: true };
}

export async function deleteProfileData(): Promise<Result> {
  const p = await myProfile();
  await db.profile.update({
    where: { id: p.id },
    data: {
      consent: false,
      consentAt: null,
      published: false,
      name: "",
      headline: "",
      about: "",
      school: "",
      grade: null,
      location: "",
      skills: [],
      subjects: [],
      projects: [],
      links: [],
      aiNotes: [],
      sourceFiles: [],
      embedding: [],
      aiGeneratedAt: null,
    },
  });
  revalidatePath("/profile");
  revalidatePublic(p.slug);
  return { ok: true };
}
