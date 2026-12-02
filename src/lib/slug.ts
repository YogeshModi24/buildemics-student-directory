import "server-only";
import { db } from "@/lib/db";

export function slugify(s: string) {
  return (
    s
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "student"
  );
}

/** A readable, unique URL slug like "aarav-mehta" or "aarav-mehta-2". */
export async function uniqueSlug(base: string, excludeProfileId?: string) {
  const root = slugify(base);
  for (let i = 1; i < 500; i++) {
    const candidate = i === 1 ? root : `${root}-${i}`;
    const taken = await db.profile.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken || taken.id === excludeProfileId) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}
