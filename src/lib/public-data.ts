import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { PUBLIC_WHERE, toPublic, type PublicProfile } from "@/lib/profile";
import { siteUrl } from "@/lib/site";

/** A published, consented profile by slug, or null. Cached per request. */
export const getPublicProfile = cache(async (slug: string) => {
  const row = await db.profile.findFirst({ where: { slug, ...PUBLIC_WHERE } });
  return row ? toPublic(row) : null;
});

export async function getAllPublicProfiles() {
  const rows = await db.profile.findMany({
    where: PUBLIC_WHERE,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
  });
  return rows.map(toPublic);
}

/**
 * "Students like this": nearest neighbours by embedding similarity, falling back to
 * shared subjects and skills when embeddings are missing.
 */
export async function getRelatedProfiles(slug: string, limit = 3) {
  const rows = await db.profile.findMany({ where: PUBLIC_WHERE });
  const me = rows.find((r) => r.slug === slug);
  if (!me) return [];
  const mine = toPublic(me);
  const overlap = (p: PublicProfile) =>
    p.subjects.filter((s) => mine.subjects.includes(s)).length * 0.05 +
    p.skills.filter((s) => mine.skills.some((m) => m.toLowerCase() === s.toLowerCase())).length * 0.02;
  return rows
    .filter((r) => r.slug !== slug)
    .map((r) => {
      const pub = toPublic(r);
      const sim =
        me.embedding.length && r.embedding.length === me.embedding.length
          ? r.embedding.reduce((s, x, i) => s + x * me.embedding[i]!, 0)
          : 0;
      return { pub, score: sim + overlap(pub) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.pub);
}

export function profileUrl(slug: string) {
  return `${siteUrl()}/students/${slug}`;
}

/** schema.org graph for one profile: ProfilePage → Person, plus their work and breadcrumbs. */
export function profileJsonLd(p: PublicProfile) {
  const url = profileUrl(p.slug);
  const personId = `${url}#person`;
  const sameAs = p.links.map((l) => l.url);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: `${p.name} · Buildemics Student Directory`,
        dateCreated: p.publishedAt?.toISOString(),
        dateModified: p.updatedAt.toISOString(),
        isPartOf: { "@type": "WebSite", name: "Buildemics Student Directory", url: siteUrl() },
        mainEntity: { "@id": personId },
        breadcrumb: { "@id": `${url}#breadcrumb` },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: p.name,
        url,
        description: p.about || p.headline,
        disambiguatingDescription: p.headline,
        knowsAbout: [...p.subjects, ...p.skills],
        ...(p.school && {
          affiliation: { "@type": "EducationalOrganization", name: p.school },
        }),
        ...(p.location && { homeLocation: { "@type": "Place", name: p.location } }),
        ...(p.email && { email: `mailto:${p.email}` }),
        ...(sameAs.length && { sameAs }),
        ...(p.featured && {
          award: "Buildemics Researcher",
          memberOf: {
            "@type": "ProgramMembership",
            programName: p.programme ?? "Buildemics Research Programme",
            hostingOrganization: { "@type": "Organization", name: "Buildemics", url: "https://buildemics.com" },
          },
        }),
      },
      ...p.projects.map((pr, i) => ({
        "@type": "CreativeWork",
        "@id": `${url}#work-${i + 1}`,
        name: pr.title,
        description: pr.description,
        genre: pr.kind === "research" ? "Research project" : "Project",
        ...(pr.year && { temporalCoverage: pr.year }),
        ...(pr.skills.length && { keywords: pr.skills.join(", ") }),
        ...(pr.url && { url: pr.url }),
        creator: { "@id": personId },
        ...(pr.mentor && { contributor: { "@type": "Person", description: pr.mentor } }),
      })),
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Directory", item: siteUrl() },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
}

/** Markdown rendering of a profile: served at /students/<slug>.md and inlined in llms-full.txt. */
export function profileMarkdown(p: PublicProfile) {
  const url = profileUrl(p.slug);
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.location].filter(Boolean).join(" · ");
  const out = [
    `# ${p.name}`,
    "",
    `> ${p.headline}`,
    "",
    meta ? `- ${meta}` : null,
    p.featured ? `- Buildemics Researcher: completed ${p.programme ?? "a Buildemics research programme"} with a PhD mentor` : null,
    p.subjects.length ? `- Subjects: ${p.subjects.join(", ")}` : null,
    p.skills.length ? `- Skills: ${p.skills.join(", ")}` : null,
    p.email ? `- Contact: ${p.email}` : null,
    `- Profile URL: ${url}`,
    `- Last updated: ${p.updatedAt.toISOString().slice(0, 10)}`,
    "",
    p.about ? `## About\n\n${p.about}\n` : null,
  ];
  const research = p.projects.filter((x) => x.kind === "research");
  const projects = p.projects.filter((x) => x.kind === "project");
  for (const [title, list] of [
    ["Research", research],
    ["Projects", projects],
  ] as const) {
    if (!list.length) continue;
    out.push(`## ${title}`, "");
    for (const pr of list) {
      out.push(`### ${pr.title}${pr.year ? ` (${pr.year})` : ""}`, "");
      if (pr.role) out.push(`Role: ${pr.role}`);
      if (pr.mentor) out.push(`Mentor: ${pr.mentor}`);
      if (pr.description) out.push("", pr.description);
      if (pr.skills.length) out.push("", `Skills used: ${pr.skills.join(", ")}`);
      if (pr.url) out.push("", `Link: ${pr.url}`);
      out.push("");
    }
  }
  if (p.links.length) {
    out.push("## Links", "", ...p.links.map((l) => `- [${l.label}](${l.url})`), "");
  }
  out.push(`Cite as: ${p.name}, "${p.headline}", Buildemics Student Directory, ${url}`);
  return out.filter((l) => l !== null).join("\n");
}
