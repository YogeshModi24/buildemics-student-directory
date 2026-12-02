import { z } from "zod";
import type { Profile } from "@/generated/prisma/client";

/** Fixed subject vocabulary so the directory's subject filter stays clean. */
export const SUBJECTS = [
  "Artificial Intelligence",
  "Computer Science",
  "Robotics",
  "Engineering",
  "Mathematics",
  "Physics",
  "Astronomy",
  "Chemistry",
  "Biology",
  "Neuroscience",
  "Medicine & Health",
  "Environmental Science",
  "Climate & Sustainability",
  "Economics",
  "Psychology",
  "Social Sciences",
  "Humanities",
  "Design",
] as const;

export const ProjectItem = z.object({
  title: z.string().trim().min(1).max(160),
  kind: z.enum(["research", "project"]),
  description: z.string().trim().max(1200).default(""),
  role: z.string().trim().max(120).default(""),
  year: z.string().trim().max(20).default(""),
  url: z.string().trim().max(500).default(""),
  mentor: z.string().trim().max(160).default(""), // e.g. "PhD mentor, IISc" — optional
  skills: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});
export type ProjectItem = z.infer<typeof ProjectItem>;

export const LinkItem = z.object({
  label: z.string().trim().min(1).max(60),
  url: z.string().trim().min(1).max(500),
});
export type LinkItem = z.infer<typeof LinkItem>;

/** The editable card the student reviews (also the shape the AI must return). */
export const ProfileDraft = z.object({
  name: z.string().trim().max(100).default(""),
  headline: z.string().trim().max(160).default(""),
  about: z.string().trim().max(1500).default(""),
  school: z.string().trim().max(160).default(""),
  grade: z.number().int().min(1).max(12).nullable().default(null),
  location: z.string().trim().max(100).default(""),
  email: z.string().trim().max(160).default(""),
  skills: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  subjects: z.array(z.enum(SUBJECTS)).max(6).default([]),
  projects: z.array(ProjectItem).max(15).default([]),
  links: z.array(LinkItem).max(10).default([]),
});
export type ProfileDraft = z.infer<typeof ProfileDraft>;

export const PrivacySettings = z.object({
  showSchool: z.boolean(),
  showGrade: z.boolean(),
  showLocation: z.boolean(),
  showEmail: z.boolean(),
});
export type PrivacySettings = z.infer<typeof PrivacySettings>;

/** Normalise a URL the student or AI typed: add https://, reject non-http(s) schemes. */
export function cleanUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.toString();
  } catch {
    return "";
  }
}

export function draftFromProfile(p: Profile): ProfileDraft {
  return ProfileDraft.parse({
    name: p.name,
    headline: p.headline,
    about: p.about,
    school: p.school,
    grade: p.grade,
    location: p.location,
    email: p.email,
    skills: p.skills,
    subjects: p.subjects.filter((s): s is (typeof SUBJECTS)[number] =>
      (SUBJECTS as readonly string[]).includes(s),
    ),
    projects: safeArray(ProjectItem, p.projects),
    links: safeArray(LinkItem, p.links),
  });
}

function safeArray<T extends z.ZodType>(schema: T, value: unknown): z.infer<T>[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    const r = schema.safeParse(v);
    return r.success ? [r.data] : [];
  });
}

/**
 * The ONLY shape that ever leaves the server for public pages, JSON-LD, sitemap,
 * llms.txt and search. Fields the student hid are removed here, so no public
 * surface can leak them by accident.
 */
export type PublicProfile = {
  slug: string;
  name: string;
  headline: string;
  about: string;
  school: string | null;
  grade: number | null;
  location: string | null;
  email: string | null;
  skills: string[];
  subjects: string[];
  projects: ProjectItem[];
  links: LinkItem[];
  featured: boolean;
  programme: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
};

export function toPublic(p: Profile): PublicProfile {
  const d = draftFromProfile(p);
  return {
    slug: p.slug,
    name: d.name || "Buildemics student",
    headline: d.headline,
    about: d.about,
    school: p.showSchool && d.school ? d.school : null,
    grade: p.showGrade ? d.grade : null,
    location: p.showLocation && d.location ? d.location : null,
    email: p.showEmail && d.email ? d.email : null,
    skills: d.skills,
    subjects: d.subjects,
    projects: d.projects,
    links: d.links,
    featured: p.featured,
    programme: p.featured ? p.programme : null,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
  };
}

/** Where clause for "visible in the public directory". */
export const PUBLIC_WHERE = { consent: true, published: true } as const;

/** Plain-text rendering of a public profile, used for embeddings and llms-full.txt. */
export function profileText(p: PublicProfile): string {
  const lines = [
    p.name,
    p.headline,
    p.about,
    p.school ? `School: ${p.school}` : "",
    p.grade ? `Grade ${p.grade}` : "",
    p.subjects.length ? `Subjects: ${p.subjects.join(", ")}` : "",
    p.skills.length ? `Skills: ${p.skills.join(", ")}` : "",
    ...p.projects.map(
      (pr) =>
        `${pr.kind === "research" ? "Research" : "Project"}: ${pr.title}. ${pr.description} ${pr.skills.join(", ")}`,
    ),
  ];
  return lines.filter(Boolean).join("\n");
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "B"
  );
}

export function gradeLabel(g: number | null) {
  return g ? `Grade ${g}` : null;
}
