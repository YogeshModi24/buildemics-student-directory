import Link from "next/link";
import type { PublicProfile } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "@/components/student-bits";

/**
 * Interactive directory card. The whole card links to the profile page; on hover/focus
 * it lifts and reveals the student's top work. Rendered on the server, so crawlers and
 * AI assistants see the same content as people.
 */
export function StudentCard({ p, match }: { p: PublicProfile; match?: string }) {
  const research = p.projects.filter((x) => x.kind === "research").length;
  const projects = p.projects.length - research;
  const top = p.projects.slice(0, 2);
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.location].filter(Boolean).join(" · ");

  return (
    <article
      className={`group relative flex h-full flex-col rounded-2xl border bg-white p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-spark/10 focus-within:-translate-y-1 focus-within:shadow-xl ${
        p.featured ? "border-lilac/70 ring-1 ring-lilac/40" : "border-line hover:border-lilac/60"
      }`}
    >
      {p.featured && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 rounded-t-2xl bg-gradient-to-b from-lavender to-transparent" />
      )}
      <div className="relative flex items-start gap-3.5">
        <Avatar name={p.name} seed={p.slug} />
        <div className="min-w-0 flex-1">
          {p.featured && (
            <div className="mb-1.5">
              <ResearcherBadge compact />
            </div>
          )}
          <h3 className="truncate text-[17px] leading-snug font-semibold text-ink">
            <Link href={`/students/${p.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none">
              {p.name}
            </Link>
          </h3>
          {meta && <p className="mt-0.5 truncate text-[13px] text-muted">{meta}</p>}
        </div>
      </div>

      <p className="relative mt-3.5 line-clamp-2 text-[14.5px] leading-relaxed text-ink/85">{p.headline}</p>

      {p.skills.length > 0 && (
        <ul className="relative mt-3.5 flex flex-wrap gap-1.5" aria-label="Skills">
          {p.skills.slice(0, 4).map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
          {p.skills.length > 4 && <li className="chip bg-chalk text-muted">+{p.skills.length - 4}</li>}
        </ul>
      )}

      {/* Revealed on hover / keyboard focus on larger screens; always visible on touch screens */}
      {top.length > 0 && (
        <div className="relative mt-4 grid transition-all duration-300 sm:grid-rows-[0fr] sm:opacity-0 sm:group-hover:grid-rows-[1fr] sm:group-hover:opacity-100 sm:group-focus-within:grid-rows-[1fr] sm:group-focus-within:opacity-100">
          <ul className="overflow-hidden">
            {top.map((pr) => (
              <li key={pr.title} className="flex gap-2 border-t border-line/80 py-2 text-[13px]">
                <span
                  className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    pr.kind === "research" ? "bg-spark/10 text-spark" : "bg-chalk text-muted"
                  }`}
                >
                  {pr.kind === "research" ? "Research" : "Project"}
                </span>
                <span className="line-clamp-1 text-ink/80">{pr.title}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative mt-auto flex items-center justify-between pt-4 text-[12.5px] text-muted">
        <span>
          {research > 0 && `${research} research`}
          {research > 0 && projects > 0 && " · "}
          {projects > 0 && `${projects} project${projects > 1 ? "s" : ""}`}
        </span>
        {match === "semantic" ? (
          <span className="text-spark">Related match</span>
        ) : (
          <span className="font-medium text-spark opacity-0 transition group-hover:opacity-100">View profile →</span>
        )}
      </div>
    </article>
  );
}
