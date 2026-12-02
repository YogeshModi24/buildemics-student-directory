// Canonical origin used for absolute URLs (sitemap, JSON-LD, Open Graph, llms.txt).
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE_NAME = "Buildemics Student Directory";
export const SITE_DESCRIPTION =
  "A public directory of school students (grades 6 to 12) and the research, projects and skills they have built, many of them with PhD mentors through Buildemics.";
