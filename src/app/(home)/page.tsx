import Link from "next/link";
import { Suspense } from "react";
import { searchDirectory } from "@/lib/search";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import { StudentCard, SparkIcon } from "@/components/student-card";
import { DirectoryFilters } from "@/components/directory-filters";
import { JsonLd } from "@/components/json-ld";
import { CountUp, Spotlight } from "@/components/motion";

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
  // Remount the grids on every new query so the staggered entrance replays.
  const resultsKey = JSON.stringify([q, sp.skill, sp.subject, grade, kind]);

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

      <section className="relative overflow-hidden border-b border-line/60 bg-white">
        <div className="blob top-[-120px] right-[-80px] h-[380px] w-[380px] bg-lilac" aria-hidden="true" />
        <div className="blob top-[120px] left-[-140px] h-[300px] w-[300px] bg-spark/30 [animation-delay:-6s]" aria-hidden="true" />
        <div className="dot-grid absolute inset-0" aria-hidden="true" />

        <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16">
          <p className="reveal inline-flex items-center gap-2 rounded-full border border-lilac/50 bg-white/70 px-3 py-1 text-xs font-semibold text-deep backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-spark/60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-spark" />
            </span>
            Student research directory · grades 6 to 12
          </p>
          <h1 className="reveal mt-5 max-w-3xl text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-ink [--d:80ms] sm:text-[60px]">
            Students who do <span className="text-shine">real research.</span>
          </h1>
          <p className="reveal mt-5 max-w-2xl text-lg leading-relaxed text-muted [--d:160ms]">
            Browse the research, projects and skills of school students, many of them mentored one-on-one by PhD
            researchers through Buildemics.
          </p>

          <dl className="reveal mt-8 grid max-w-2xl grid-cols-2 gap-3 [--d:240ms] sm:grid-cols-4">
            {(
              [
                [result.stats.students, "Students"],
                [result.stats.researchers, "Buildemics Researchers"],
                [result.stats.research, "Research projects"],
                [result.stats.subjects, "Subjects"],
              ] as const
            ).map(([n, label]) => (
              <div key={label} className="rounded-2xl border border-line/80 bg-white/70 px-4 py-3 backdrop-blur">
                <dd className="text-2xl font-bold tracking-tight text-ink">
                  <CountUp value={n} />
                </dd>
                <dt className="text-xs text-muted">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="reveal mt-8 max-w-3xl [--d:320ms]">
            <Suspense>
              <DirectoryFilters facets={result.facets} />
            </Suspense>
          </div>
        </div>
      </section>

      <div id="results" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6">
        {filtered && (
          <p className="pop-in mb-6 flex flex-wrap items-center gap-2 text-sm text-muted" aria-live="polite">
            <span>
              <span className="font-semibold text-ink">{result.profiles.length}</span> result{result.profiles.length === 1 ? "" : "s"}
              {q && (
                <>
                  {" "}for <span className="font-medium text-ink">“{q}”</span>
                </>
              )}
            </span>
            {q && result.semantic && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-spark to-deep px-2.5 py-1 text-xs font-semibold text-white">
                <SparkIcon /> AI semantic search
              </span>
            )}
          </p>
        )}

        {result.profiles.length === 0 ? (
          <div className="card pop-in mx-auto max-w-lg p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender text-2xl">🔭</div>
            <p className="mt-4 text-lg font-semibold">No students match yet</p>
            <p className="mt-2 text-sm text-muted">Try a broader search, a different subject, or clear the filters.</p>
            <Link href="/" className="btn-outline mt-5">
              Show everyone
            </Link>
          </div>
        ) : (
          <Spotlight key={resultsKey}>
            {featured.length > 0 && (
              <section aria-labelledby="featured-h" className="mb-14">
                <div className="mb-5 flex items-end gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-spark to-deep text-white shadow-lg shadow-spark/30">
                    <SparkIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 id="featured-h" className="text-xl font-bold tracking-tight">
                      Buildemics Researchers
                    </h2>
                    <p className="text-sm text-muted">Completed a research programme with a PhD mentor.</p>
                  </div>
                </div>
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {featured.map((p, i) => (
                    <li key={p.slug}>
                      <StudentCard p={p} match={p.match} index={i} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {others.length > 0 && (
              <section aria-labelledby="all-h">
                <h2 id="all-h" className="mb-5 text-xl font-bold tracking-tight">
                  {featured.length ? "More students" : "Students"}
                </h2>
                <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((p, i) => (
                    <li key={p.slug}>
                      <StudentCard p={p} match={p.match} index={featured.length + i} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Spotlight>
        )}

        {!filtered && (
          <section aria-labelledby="how-h" className="mt-20">
            <h2 id="how-h" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
              From resume to research profile <span className="text-spark">in a minute</span>
            </h2>
            <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                ["Upload", "Drop in your resume, project files or a few lines about what you built.", "M12 16V4m0 0l-4 4m4-4l4 4M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"],
                ["AI drafts your card", "Gemini pulls out your research, projects and skills. You edit every word.", "M12 3l1.9 5.2L19 10l-5.1 1.8L12 17l-1.9-5.2L5 10l5.1-1.8L12 3z"],
                ["Publish with consent", "Your card goes live only when you say so. Hide it or any detail at any time.", "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z M9 12l2 2 4-4"],
              ].map(([t, d, icon], i) => (
                <li key={t} className="card relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-spark/10">
                  <span className="absolute top-4 right-5 text-5xl font-black text-lavender">{i + 1}</span>
                  <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-spark">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={icon} />
                    </svg>
                  </span>
                  <h3 className="relative mt-4 font-semibold">{t}</h3>
                  <p className="relative mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="relative mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-deep via-[#3d1bb8] to-spark p-8 text-white sm:p-12">
          <div className="blob top-[-80px] right-[-40px] h-64 w-64 bg-lilac/60" aria-hidden="true" />
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,#000,transparent_70%)]" aria-hidden="true" />
          <div className="relative max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Built something? Show it.</h2>
            <p className="mt-3 text-white/80">
              Upload your resume or projects and AI drafts your profile card in seconds. You review every word, and
              nothing goes public until you say so.
            </p>
            <Link href="/signup" className="btn mt-6 bg-white text-spark shadow-xl shadow-deep/30 hover:bg-lavender">
              Create your profile <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
