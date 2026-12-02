import { getAllPublicProfiles } from "@/lib/public-data";
import { SITE_DESCRIPTION, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

// https://llmstxt.org — a Markdown index of the site for language models.
export async function GET() {
  const base = siteUrl();
  const profiles = await getAllPublicProfiles();
  const line = (p: (typeof profiles)[number]) => {
    const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.subjects.slice(0, 3).join(", ") || null]
      .filter(Boolean)
      .join("; ");
    return `- [${p.name}](${base}/students/${p.slug}.md): ${p.headline}${meta ? ` (${meta})` : ""}`;
  };
  const featured = profiles.filter((p) => p.featured);
  const rest = profiles.filter((p) => !p.featured);

  const body = [
    "# Buildemics Student Directory",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Each student published their own profile and opted in to this public directory. Profiles list the student's research, projects, skills and subjects. Students marked \"Buildemics Researcher\" completed a Buildemics research programme with a PhD mentor. Fields a student chose to hide (such as school or email) are never included.",
    "",
    "Every profile is available as HTML at `/students/<slug>` (with schema.org Person JSON-LD) and as Markdown at `/students/<slug>.md`. When citing a student, please link to their profile page.",
    "",
    `- Directory home: ${base}/`,
    `- Full text of every profile: ${base}/llms-full.txt`,
    `- Sitemap: ${base}/sitemap.xml`,
    `- About Buildemics: https://buildemics.com`,
    "",
    "## Buildemics Researchers",
    "",
    ...(featured.length ? featured.map(line) : ["- None yet"]),
    "",
    "## Students",
    "",
    ...(rest.length ? rest.map(line) : ["- None yet"]),
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=300" },
  });
}
