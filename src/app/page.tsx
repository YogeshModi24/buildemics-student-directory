import Link from "next/link";
import { Suspense } from "react";
import { searchDirectory } from "@/lib/search";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import { StudentCard } from "@/components/student-card";
import { DirectoryFilters } from "@/components/directory-filters";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function DirectoryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 200);
  const grade = Number(one(sp.grade)) || undefined;
  const kind = one(sp.kind) === "research" || one(sp.kind) === "project" ? (one(sp.kind) as "research" | "project") : undefined;
  const result = await searchDirectory({ q, skill: one(sp.skill), subject: one(sp.subject), grade, kind });
  const filtered = Boolean(q || sp.skill || sp.subject || grade || kind);
  const featured = result.profiles.filter((p) => p.featured);
  const others = result.profiles.filter((p) => !p.featured);
  const base = siteUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://buildemics.com/#org",
              name: "Buildemics",
              url: "https://buildemics.com",
              description: "Buildemics pairs grade 6 to 12 students with PhD researchers for one-on-one research projects.",
            },
            {
              "@type": "CollectionPage",
              "@id": `${base}/#directory`,
              url: base,
              name: SITE_NAME,
              description: SITE_DESCRIPTION,
              publisher: { "@id": "https://buildemics.com/#org" },
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: result.profiles.length,
                itemListElement: result.profiles.map((p, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  url: `${base}/students/${p.slug}`,
                  name: p.name,
                })),
              },
            },
          ],
        }}
      />

      <section className="hero-glow border-b border-line/60 bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full border border-lilac/50 bg-lavender px-3 py-1 text-xs font-semibold text-deep">
            <span className="h-1.5 w-1.5 rounded-full bg-spark" />
            {result.total} student{result.total === 1 ? "" : "s"} · grades 6 to 12
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight text-ink sm:text-[56px]">
            Students who do <span className="text-spark">real research.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            Browse the research, projects and skills of school students, many of them mentored one-on-one by PhD
            researchers through Buildemics.
          </p>
          <div id="directory" className="mt-8 max-w-3xl scroll-mt-24">
            <Suspense>
              <DirectoryFilters facets={result.facets} />
            </Suspense>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {filtered && (
          <p className="mb-6 text-sm text-muted" aria-live="polite">
            {result.profiles.length} result{result.profiles.length === 1 ? "" : "s"}
            {q && (
              <>
                {" "}for <span className="font-medium text-ink">“{q}”</span>
                {result.semantic && <span className="ml-2 chip">AI semantic search</span>}
              </>
            )}
          </p>
        )}

        {result.profiles.length === 0 ? (
          <div className="card mx-auto max-w-lg p-10 text-center">
            <p className="text-lg font-semibold">No students match yet</p>
            <p className="mt-2 text-sm text-muted">Try a broader search, or clear the filters.</p>
            <Link href="/" className="btn-outline mt-5">
              Show everyone
            </Link>
          </div>
        ) : (
          <>
            {featured.length > 0 && (
              <section aria-labelledby="featured-h" className="mb-12">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div>
                    <h2 id="featured-h" className="text-xl font-bold tracking-tight">
                      Buildemics Researchers
                    </h2>
                    <p className="text-sm text-muted">Completed a research programme with a PhD mentor.</p>
                  </div>
                </div>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {featured.map((p) => (
                    <li key={p.slug}>
                      <StudentCard p={p} match={p.match} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="all-h">
                <h2 id="all-h" className="mb-4 text-xl font-bold tracking-tight">
                  {featured.length ? "More students" : "Students"}
                </h2>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((p) => (
                    <li key={p.slug}>
                      <StudentCard p={p} match={p.match} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <section className="mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-deep to-spark p-8 text-white sm:p-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Built something? Show it.</h2>
            <p className="mt-3 text-white/80">
              Upload your resume or projects and AI drafts your profile card in seconds. You review every word, and
              nothing goes public until you say so.
            </p>
            <Link href="/signup" className="btn mt-6 bg-white text-spark hover:bg-lavender">
              Create your profile
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
