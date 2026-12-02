import { getPublicProfile, profileMarkdown, profileUrl } from "@/lib/public-data";

export const dynamic = "force-dynamic";

// Served publicly at /students/<slug>.md (see the rewrite in next.config.ts).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return new Response("Not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(profileMarkdown(p), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      link: `<${profileUrl(p.slug)}>; rel="canonical"`,
      "cache-control": "public, max-age=0, s-maxage=300",
    },
  });
}
