import "server-only";
import { db } from "@/lib/db";
import { embed } from "@/lib/ai";
import { PUBLIC_WHERE, profileText, toPublic, type PublicProfile } from "@/lib/profile";

export type DirectoryQuery = {
  q?: string;
  skill?: string;
  subject?: string;
  grade?: number;
  kind?: "research" | "project";
};

export type DirectoryResult = {
  profiles: (PublicProfile & { match?: "semantic" | "keyword" | "both" })[];
  semantic: boolean;
  facets: { skills: string[]; subjects: string[]; grades: number[] };
  total: number;
  stats: { students: number; researchers: number; research: number; subjects: number };
};

// Cosine similarity (vectors are stored unit-normalised, so this is a dot product).
function cosine(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) return 0;
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

const SEMANTIC_MIN = Number(process.env.SEMANTIC_MIN ?? 0.58);
const SEMANTIC_MARGIN = Number(process.env.SEMANTIC_MARGIN ?? 0.035);
const queryCache = new Map<string, number[] | null>();

/**
 * Directory search. The directory is small (hundreds of profiles), so we load the
 * public set once per request and rank in memory. Ranking = semantic similarity
 * (Gemini embeddings) blended with keyword matches. Featured researchers always
 * sort first. At larger scale this moves to pgvector + Postgres full-text search.
 */
export async function searchDirectory(query: DirectoryQuery): Promise<DirectoryResult> {
  const rows = await db.profile.findMany({
    where: PUBLIC_WHERE,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
  });

  const all = rows.map((r) => ({ pub: toPublic(r), embedding: r.embedding }));
  const facets = buildFacets(all.map((a) => a.pub));
  const stats = {
    students: all.length,
    researchers: all.filter((a) => a.pub.featured).length,
    research: all.reduce((n, a) => n + a.pub.projects.filter((p) => p.kind === "research").length, 0),
    subjects: facets.subjects.length,
  };

  const list = all.filter(({ pub }) => {
    if (query.grade && pub.grade !== query.grade) return false;
    if (query.subject && !pub.subjects.includes(query.subject)) return false;
    if (query.kind && !pub.projects.some((p) => p.kind === query.kind)) return false;
    if (query.skill) {
      const s = query.skill.toLowerCase();
      const has =
        pub.skills.some((k) => k.toLowerCase() === s) ||
        pub.projects.some((p) => p.skills.some((k) => k.toLowerCase() === s));
      if (!has) return false;
    }
    return true;
  });

  const q = query.q?.trim();
  if (!q) {
    return { profiles: list.map((a) => a.pub), semantic: false, facets, total: all.length, stats };
  }

  // Keyword score: share of query terms found in the profile text (names and titles weigh more).
  const terms = q
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#.]+/u)
    .filter((t) => t.length > 1 && !STOP.has(t));
  const keyword = (p: PublicProfile) => {
    if (!terms.length) return 0;
    const body = profileText(p).toLowerCase();
    const strong = [p.name, p.headline, ...p.skills, ...p.projects.map((x) => x.title)].join(" ").toLowerCase();
    let score = 0;
    let found = 0;
    for (const t of terms) {
      if (strong.includes(t)) score += 1;
      else if (body.includes(t)) score += 0.6;
      else continue;
      found++;
    }
    // A keyword hit needs every meaningful term somewhere in the profile.
    return found === terms.length ? score / terms.length : 0;
  };

  let qVec = queryCache.get(q.toLowerCase());
  if (qVec === undefined) {
    qVec = await embed(q, "RETRIEVAL_QUERY");
    if (queryCache.size > 500) queryCache.clear();
    queryCache.set(q.toLowerCase(), qVec);
  }
  const semantic = Boolean(qVec);

  // Embedding similarities sit in a narrow band (about 0.5–0.75), so a fixed cutoff is either too loose
  // or too strict. Keep the best match plus anything within SEMANTIC_MARGIN of it, above an absolute floor.
  const sims = list.map((a) => (qVec && a.embedding.length ? cosine(qVec, a.embedding) : 0));
  const top = Math.max(0, ...sims);
  const sorted = [...sims].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  // ...and clearly above the typical (median) profile, so vague queries don't match everyone.
  // If even the best match barely beats the median, the query isn't specific enough for a semantic match.
  const cutoff = top - median < 0.025 ? Infinity : Math.max(SEMANTIC_MIN, top - SEMANTIC_MARGIN, Math.min(median + 0.04, top));

  const scored = list
    .map((a, i) => {
      const kw = keyword(a.pub);
      const sem = sims[i]!;
      const semHit = sem >= cutoff;
      const kwHit = kw > 0;
      const score = (semHit ? sem : 0) * 0.7 + kw * 0.3;
      const match: "semantic" | "keyword" | "both" | undefined =
        semHit && kwHit ? "both" : semHit ? "semantic" : kwHit ? "keyword" : undefined;
      return { ...a, score, match };
    })
    .filter((a) => a.match);

  // Best match first; the page still groups Buildemics Researchers above other students.
  scored.sort((x, y) => y.score - x.score || Number(y.pub.featured) - Number(x.pub.featured));
  return {
    profiles: scored.map((a) => ({ ...a.pub, match: a.match })),
    semantic,
    facets,
    total: all.length,
    stats,
  };
}

function buildFacets(list: PublicProfile[]) {
  const skillCount = new Map<string, { label: string; n: number }>();
  for (const p of list) {
    for (const s of new Set(p.skills)) {
      const k = s.toLowerCase();
      const cur = skillCount.get(k);
      skillCount.set(k, { label: cur?.label ?? s, n: (cur?.n ?? 0) + 1 });
    }
  }
  const skills = [...skillCount.values()]
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
    .slice(0, 40)
    .map((s) => s.label);
  const subjects = [...new Set(list.flatMap((p) => p.subjects))].sort();
  const grades = [...new Set(list.map((p) => p.grade).filter((g): g is number => g !== null))].sort((a, b) => a - b);
  return { skills, subjects, grades };
}

const STOP = new Set([
  "a", "an", "the", "and", "or", "of", "in", "on", "for", "to", "with", "who", "did", "do", "does",
  "students", "student", "that", "is", "are", "was", "were", "have", "has", "about", "on", "at", "by",
  "find", "show", "me", "any", "some", "kids", "people", "interested", "into", "like", "work", "worked",
  // Words nearly every profile contains carry no signal here.
  "research", "researching", "researcher", "project", "projects", "built", "build", "building", "made", "school",
]);
