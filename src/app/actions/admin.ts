"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const Input = z.object({
  profileId: z.string().min(1),
  featured: z.boolean(),
  programme: z.string().trim().max(160).optional(),
});

/** Admin flag: mark a student as a "Buildemics Researcher" (completed a research programme). */
export async function setFeatured(input: unknown) {
  const user = await getCurrentUser();
  if (!user?.isAdmin) return { ok: false as const, error: "Admins only" };
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid input" };
  const { profileId, featured, programme } = parsed.data;
  const p = await db.profile.update({
    where: { id: profileId },
    data: { featured, programme: featured ? programme || "Buildemics Research Programme" : null },
  });
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/students/${p.slug}`);
  return { ok: true as const };
}
