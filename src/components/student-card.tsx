import Link from "next/link";
import type { PublicProfile } from "@/lib/profile";
import { Avatar, ResearcherBadge } from "@/components/student-bits";

/**
 * Interactive directory card. The whole card links to the profile page; on hover/focus
 * it lifts, a glow follows the cursor (see <Spotlight>), and the student's top work slides
 * open. Rendered on the server, so crawlers and AI assistants see the same content as people.
 */
export function StudentCard({ p, match, index = 0 }: { p: PublicProfile; match?: string; index?: number }) {
  const research = p.projects.filter((x) => x.kind === "research").length;
  const projects = p.projects.length - research;
  const top = p.projects.slice(0, 2);
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.location].filter(Boolean).join(" · ");

  return (
    <article
      style={{ "--d": `${Math.min(index, 12) * 55}ms` } as React.CSSProperties}
      className={`reveal spotlight group flex h-full flex-col rounded-2xl p-5 transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_22px_50px_-20px_rgb(92_31_208/0.35)] focus-within:-translate-y-1.5 ${
        p.featured ? "ring-animated" : "border border-line bg-white hover:border-lilac/70"
      }`}
    >
      {p.featured && (
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 rounded-t-2xl bg-gradient-to-b from-lavender to-transparent" />
      )}
      <div className="flex items-start gap-3.5">
        <div className="transition duration-300 group-hover:scale-105 group-hover:-rotate-3">
          <Avatar name={p.name} seed={p.slug} />
        </div>
        <div className="min-w-0 flex-1">
          {p.featured && (
            <div className="mb-1.5">
              <ResearcherBadge compact />
            </div>
          )}
          <h3 className="truncate text-[17px] leading-snug font-semibold text-ink">
            <Link href={`/students/${p.slug}`} className="after:absolute after:inset-0 after:z-10 after:rounded-2xl focus:outline-none">
              {p.name}
            </Link>
          </h3>
          {meta && <p className="mt-0.5 truncate text-[13px] text-muted">{meta}</p>}
        </div>
      </div>

      <p className="mt-3.5 line-clamp-2 text-[14.5px] leading-relaxed text-ink/85">{p.headline}</p>

      {p.skills.length > 0 && (
        <ul className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Skills">
          {p.skills.slice(0, 4).map((s) => (
            <li key={s} className="chip transition group-hover:bg-[#ece4fd]">
              {s}
            </li>
          ))}
          {p.skills.length > 4 && <li className="chip bg-chalk text-muted">+{p.skills.length - 4}</li>}
        </ul>
      )}

      {/* Slides open on hover / keyboard focus on larger screens; always visible on touch screens */}
      {top.length > 0 && (
        <div className="mt-4 grid transition-all duration-500 ease-out sm:grid-rows-[0fr] sm:opacity-0 sm:group-hover:grid-rows-[1fr] sm:group-hover:opacity-100 sm:group-focus-within:grid-rows-[1fr] sm:group-focus-within:opacity-100">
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

      <div className="mt-auto flex items-center justify-between pt-4 text-[12.5px] text-muted">
        <span>
          {research > 0 && `${research} research`}
          {research > 0 && projects > 0 && " · "}
          {projects > 0 && `${projects} project${projects > 1 ? "s" : ""}`}
        </span>
        {match === "semantic" ? (
          <span className="inline-flex items-center gap-1 text-spark">
            <SparkIcon /> Related match
          </span>
        ) : (
          <span className="inline-flex translate-x-[-4px] items-center gap-1 font-medium text-spark opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">
            View profile <span aria-hidden="true">→</span>
          </span>
        )}
      </div>
    </article>
  );
}

export function SparkIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M10 1.5l1.9 5.2 5.6 1.3-4.4 3.6.9 5.9L10 14.6l-4 2.9.9-5.9L2.5 8l5.6-1.3L10 1.5z" />
    </svg>
  );
}
