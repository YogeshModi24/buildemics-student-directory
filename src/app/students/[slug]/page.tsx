import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicProfile, profileJsonLd, profileUrl } from "@/lib/public-data";
import { JsonLd } from "@/components/json-ld";
import { Avatar, ResearcherBadge } from "@/components/student-bits";
import { ShareButton } from "@/components/share-button";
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
    openGraph: {
      type: "profile",
      title: p.name,
      description,
      url: `/students/${p.slug}`,
    },
    twitter: { card: "summary_large_image", title: p.name, description },
  };
}

export default async function StudentPage({ params }: Props) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  if (!p) notFound();

  const research = p.projects.filter((x) => x.kind === "research");
  const projects = p.projects.filter((x) => x.kind === "project");
  const url = profileUrl(p.slug);
  const updated = p.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <JsonLd data={profileJsonLd(p)} />
      <div className="hero-glow border-b border-line/60 bg-white">
        <div className="mx-auto max-w-4xl px-4 pt-6 pb-10 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            <Link href="/" className="hover:text-spark">
              Directory
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink">{p.name}</span>
          </nav>

          <header className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-start">
            <Avatar name={p.name} seed={p.slug} size={88} />
            <div className="min-w-0 flex-1">
              {p.featured && (
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <ResearcherBadge />
                  {p.programme && <span className="text-sm text-muted">{p.programme}</span>}
                </div>
              )}
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{p.name}</h1>
              <p className="mt-2 text-lg leading-relaxed text-ink/80">{p.headline}</p>
              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                {p.grade && (
                  <div className="flex gap-1.5">
                    <dt className="sr-only">Grade</dt>
                    <dd>Grade {p.grade}</dd>
                  </div>
                )}
                {p.school && (
                  <div className="flex gap-1.5">
                    <dt className="sr-only">School</dt>
                    <dd>{p.school}</dd>
                  </div>
                )}
                {p.location && (
                  <div className="flex gap-1.5">
                    <dt className="sr-only">Location</dt>
                    <dd>{p.location}</dd>
                  </div>
                )}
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
                    {l.label} ↗
                  </a>
                ))}
              </div>
            </div>
          </header>
        </div>
      </div>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0 space-y-10">
          {p.about && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="text-lg font-bold">
                About
              </h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink/85">{p.about}</p>
            </section>
          )}
          {research.length > 0 && <WorkList id="research" title="Research" items={research} />}
          {projects.length > 0 && <WorkList id="projects" title="Projects" items={projects} />}
        </article>

        <aside className="space-y-6">
          {p.subjects.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-muted">Subjects</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.subjects.map((s) => (
                  <li key={s}>
                    <Link href={`/?subject=${encodeURIComponent(s)}`} className="chip hover:bg-spark hover:text-white">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.skills.length > 0 && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-muted">Skills</h2>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.skills.map((s) => (
                  <li key={s}>
                    <Link href={`/?skill=${encodeURIComponent(s)}`} className="chip bg-chalk text-ink hover:bg-spark hover:text-white">
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="rounded-2xl bg-lavender p-5 text-sm">
            <h2 className="font-semibold text-deep">Cite this profile</h2>
            <p className="mt-2 break-words text-ink/80">
              {p.name}, “{p.headline}”, Buildemics Student Directory, updated {updated}. {url}
            </p>
            <a href={`/students/${p.slug}.md`} className="mt-3 inline-block font-medium text-spark hover:underline">
              Plain-text version (Markdown)
            </a>
          </section>
        </aside>
      </div>
      <p className="mx-auto max-w-4xl px-4 text-xs text-muted sm:px-6">
        Published by the student with consent · Last updated <time dateTime={p.updatedAt.toISOString()}>{updated}</time>
      </p>
    </>
  );
}

function WorkList({ id, title, items }: { id: string; title: string; items: ProjectItem[] }) {
  return (
    <section aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-lg font-bold">
        {title}
      </h2>
      <ol className="mt-4 space-y-4">
        {items.map((pr, i) => (
          <li key={i} id={`${id}-${i + 1}`} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <h3 className="text-[17px] font-semibold">{pr.title}</h3>
              {pr.year && <span className="text-sm text-muted">{pr.year}</span>}
            </div>
            {(pr.role || pr.mentor) && (
              <p className="mt-1 text-sm text-muted">{[pr.role, pr.mentor && `Mentor: ${pr.mentor}`].filter(Boolean).join(" · ")}</p>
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
          </li>
        ))}
      </ol>
    </section>
  );
}
