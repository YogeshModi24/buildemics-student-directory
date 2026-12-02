import { getAllPublicProfiles, profileMarkdown } from "@/lib/public-data";
import { SITE_DESCRIPTION } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const profiles = await getAllPublicProfiles();
  const body = [
    "# Buildemics Student Directory: all profiles",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    ...profiles.map((p) => `${profileMarkdown(p)}\n\n---\n`),
  ].join("\n");
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=300" },
  });
}
