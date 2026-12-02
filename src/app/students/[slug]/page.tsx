import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile, getRelatedProfiles, profileJsonLd, profileUrl } from "@/lib/public-data";
import { JsonLd } from "@/components/json-ld";
import { Avatar, ResearcherBadge } from "@/components/student-bits";
import { ShareButton } from "@/components/share-button";
import { CopyButton } from "@/components/copy-button";
import { StudentCard } from "@/components/student-card";
import { Spotlight } from "@/components/motion";
import type { ProjectItem } from "@/lib/profile";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const description = [p.headline, p.about].filter(Boolean).join(" ").slice(0, 300);
  return {
    title: `${p.name}: ${p.headline}`.slice(0, 90),
    description,
    alternates: {
      canonical: `/students/${p.slug}`,
      types: { "text/markdown": `/students/${p.slug}.md` },
    },
    openGraph: { type: "profile", title: p.name, description, url: `/students/${p.slug}` },
    twitter: { card: "summary_large_image", title: p.name, description },
  };
}

export default async function StudentPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();
  const related = await getRelatedProfiles(p.slug);

  const research = p.projects.filter((x) => x.kind === "research");
  const projects = p.projects.filter((x) => x.kind === "project");
  const url = profileUrl(p.slug);
  const updated = p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const citation = `${p.name}, “${p.headline}”, Buildemics Student Directory, updated ${updated}. ${url}`;
  const stats = [
    [research.length, research.length === 1 ? "Research project" : "Research projects"],
    [projects.length, projects.length === 1 ? "Project" : "Projects"],
    [p.skills.length, "Skills"],
  ] as const;

  return (
    <>
      <JsonLd data={profileJsonLd(p)} />

      {/* Cover band */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-deep via-spark to-lilac sm:h-52">
        <div className="blob top-[-60px] left-[10%] h-56 w-56 bg-lilac/70" aria-hidden="true" />
        <div className="blob right-[5%] bottom-[-80px] h-64 w-64 bg-deep/70 [animation-delay:-8s]" aria-hidden="true" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_bottom,#000,transparent)]" aria-hidden="true" />
        <nav aria-label="Breadcrumb" className="relative mx-auto max-w-4xl px-4 pt-5 text-sm text-white/75 sm:px-6">
          <Link href="/" className="transition hover:text-white">
            ← Directory
          </Link>
        </nav>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <header className="reveal relative -mt-20 rounded-3xl border border-line bg-white p-6 shadow-[0_30px_60px_-30px_rgb(47_26_163/0.35)] sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="-mt-14 rounded-[26px] bg-white p-1.5 shadow-lg sm:-mt-16">
              <Avatar name={p.name} seed={p.slug} size={96} />
            </div>
            <div className="min-w-0 flex-1">
              {p.featured && (
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <ResearcherBadge />
                  {p.programme && <span className="text-sm text-muted">{p.programme}</span>}
                </div>
              )}
              <h1 className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">{p.name}</h1>
              <p className="mt-2 text-lg leading-relaxed text-ink/80">{p.headline}</p>
              <dl className="mt-4 flex flex-wrap gap-2 text-sm text-muted">
                {[
                  ["Grade", p.grade ? `Grade ${p.grade}` : null, "M4 6l8-3 8 3-8 3-8-3zm3 2v5c0 1.5 2.5 3 5 3s5-1.5 5-3V8"],
                  ["School", p.school, "M3 21h18M5 21V9l7-5 7 5v12M10 21v-5h4v5"],
                  ["Location", p.location, "M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11zm0-8a3 3 0 100-6 3 3 0 000 6z"],
                ]
                  .filter(([, v]) => v)
                  .map(([k, v, icon]) => (
                    <div key={k} className="inline-flex items-center gap-1.5 rounded-full bg-chalk px-3 py-1">
                      <dt className="sr-only">{k}</dt>
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-spark" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                        <path d={icon!} />
                      </svg>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
              <div className="mt-6 flex flex-wrap gap-2">
                <ShareButton url={url} title={`${p.name} on the Buildemics Student Directory`} />
                {p.email && (
                  <a href={`mailto:${p.email}`} className="btn-primary">
                    Contact
                  </a>
                )}
                {p.links.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost border border-line bg-white">
                    {l.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-3 divide-x divide-line rounded-2xl bg-lavender/60 py-3 text-center">
            {stats.map(([n, label]) => (
              <div key={label}>
                <p className="text-xl font-bold text-deep">{n}</p>
                <p className="text-xs text-muted">{label}</p>
              </div>
            ))}
          </div>
        </header>
      </div>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0 space-y-12">
          {p.about && (
            <section aria-labelledby="about-h" className="reveal [--d:120ms]">
              <h2 id="about-h" className="text-lg font-bold">
                About
              </h2>
              <p className="mt-3 text-[16.5px] leading-[1.75] text-ink/85">{p.about}</p>
            </section>
          )}
          {research.length > 0 && <WorkList id="research" title="Research" items={research} />}
          {projects.length > 0 && <WorkList id="projects" title="Projects" items={projects} />}
        </article>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {p.subjects.length > 0 && (
            <section className="card reveal p-5 [--d:160ms]">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Subjects</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <li key={s}>
                    <Link href={`/?subject=${encodeURIComponent(s)}#results`} className="chip transition hover:bg-spark hover:text-white">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.skills.length > 0 && (
            <section className="card reveal p-5 [--d:220ms]">
              <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">Skills</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <li key={s}>
                    <Link href={`/?skill=${encodeURIComponent(s)}#results`} className="chip bg-chalk text-ink transition hover:bg-spark hover:text-white">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="reveal rounded-2xl border border-lilac/40 bg-gradient-to-br from-lavender to-white p-5 text-sm [--d:280ms]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-deep">Cite this profile</h2>
              <CopyButton text={citation} />
            </div>
            <p className="mt-2 break-words text-ink/75">{citation}</p>
            <a href={`/students/${p.slug}.md`} className="mt-3 inline-block font-medium text-spark hover:underline">
              Plain-text version (Markdown)
            </a>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-h" className="border-t border-line bg-white/60">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h2 id="related-h" className="text-xl font-bold tracking-tight">
              Students with similar work
            </h2>
            <Spotlight className="mt-5">
              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((r, i) => (
                  <li key={r.slug}>
                    <StudentCard p={r} index={i} />
                  </li>
                ))}
              </ul>
            </Spotlight>
          </div>
        </section>
      )}

      <p className="mx-auto max-w-4xl px-4 py-6 text-xs text-muted sm:px-6">
        Published by the student with consent · Last updated <time dateTime={p.updatedAt.toISOString()}>{updated}</time>
      </p>
    </>
  );
}

function WorkList({ id, title, items }: { id: string; title: string; items: ProjectItem[] }) {
  return (
    <section aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="flex items-center gap-2 text-lg font-bold">
        {title}
        <span className="rounded-full bg-lavender px-2 py-0.5 text-xs font-semibold text-spark">{items.length}</span>
      </h2>
      {/* Timeline */}
      <ol className="relative mt-5 space-y-5 border-l-2 border-dashed border-lilac/50 pl-6">
        {items.map((pr, i) => (
          <li key={i} id={`${id}-${i + 1}`} style={{ "--d": `${150 + i * 90}ms` } as React.CSSProperties} className="reveal relative">
            <span
              className={`absolute top-6 -left-[33px] h-4 w-4 rounded-full border-4 border-chalk ${id === "research" ? "bg-spark" : "bg-lilac"}`}
              aria-hidden="true"
            />
            <div className="card group p-5 transition duration-300 hover:-translate-y-0.5 hover:border-lilac/70 hover:shadow-[0_18px_40px_-24px_rgb(92_31_208/0.45)] sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <h3 className="text-[17px] font-semibold">{pr.title}</h3>
                {pr.year && <span className="rounded-full bg-chalk px-2.5 py-0.5 text-xs font-medium text-muted">{pr.year}</span>}
              </div>
              {(pr.role || pr.mentor) && (
                <p className="mt-1.5 text-sm text-muted">
                  {pr.role}
                  {pr.role && pr.mentor && " · "}
                  {pr.mentor && <span className="font-medium text-deep">Mentor: {pr.mentor}</span>}
                </p>
              )}
              {pr.description && <p className="mt-3 leading-relaxed text-ink/85">{pr.description}</p>}
              {(pr.skills.length > 0 || pr.url) && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {pr.skills.map((s) => (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  ))}
                  {pr.url && (
                    <a href={pr.url} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto text-sm font-medium text-spark hover:underline">
                      View project ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
