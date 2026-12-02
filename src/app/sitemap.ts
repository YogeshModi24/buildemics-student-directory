import type { MetadataRoute } from "next";
import { getAllPublicProfiles } from "@/lib/public-data";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// Only consented + published profiles are listed; hiding a profile removes it on the next fetch.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const profiles = await getAllPublicProfiles();
  const latest = profiles.reduce<Date>((d, p) => (p.updatedAt > d ? p.updatedAt : d), new Date(0));
  return [
    { url: base, lastModified: profiles.length ? latest : new Date(), changeFrequency: "daily", priority: 1 },
    ...profiles.map((p) => ({
      url: `${base}/students/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "weekly" as const,
      priority: p.featured ? 0.9 : 0.7,
    })),
  ];
}
