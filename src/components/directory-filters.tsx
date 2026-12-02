"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

type Facets = { skills: string[]; subjects: string[]; grades: number[] };

const SUGGESTIONS = [
  "Students who did climate research",
  "Built a robot",
  "AI and machine learning",
  "Space and astronomy",
  "Psychology and the brain",
];

export function DirectoryFilters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const q = params.get("q") ?? "";
  const subject = params.get("subject") ?? "";

  // Dim the results and show the top progress bar while the server renders a new search.
  useEffect(() => {
    if (pending) document.documentElement.dataset.searching = "1";
    else delete document.documentElement.dataset.searching;
  }, [pending]);

  // "/" focuses search, like GitHub and Linear.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    start(() => router.replace(qs ? `/?${qs}#results` : "/#results", { scroll: false }));
  }

  const active = ["q", "skill", "subject", "grade", "kind"].some((k) => params.get(k));

  return (
    <div className="space-y-4">
      {pending && <div className="progress-bar" aria-hidden="true" />}
      <form
        role="search"
        action="/"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
        }}
        className="group relative"
      >
        <div className="pointer-events-none absolute -inset-1 rounded-[22px] bg-gradient-to-r from-lilac/40 via-spark/25 to-lilac/40 opacity-0 blur-md transition duration-500 group-focus-within:opacity-100" />
        <label htmlFor="q" className="sr-only">
          Search students
        </label>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-4 z-10 h-5 w-5 -translate-y-1/2 text-muted transition group-focus-within:text-spark" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        <input
          ref={input}
          id="q"
          name="q"
          key={q}
          defaultValue={q}
          placeholder="Search by topic, skill or idea…"
          className="input relative h-14 rounded-2xl pr-32 pl-12 text-base shadow-[0_8px_30px_-12px_rgb(47_26_163/0.25)] focus:ring-0"
          autoComplete="off"
          enterKeyHint="search"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-28 hidden -translate-y-1/2 rounded-md border border-line bg-chalk px-1.5 py-0.5 text-xs font-medium text-muted sm:block group-focus-within:opacity-0">
          /
        </kbd>
        <button type="submit" className="btn-primary absolute top-1/2 right-2 z-10 -translate-y-1/2">
          {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-label="Searching" /> : "Search"}
        </button>
      </form>

      {!q && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 text-muted">
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-spark" fill="currentColor" aria-hidden="true">
              <path d="M10 1.5l1.9 5.2 5.6 1.3-4.4 3.6.9 5.9L10 14.6l-4 2.9.9-5.9L2.5 8l5.6-1.3L10 1.5z" />
            </svg>
            AI search, try:
          </span>
          {SUGGESTIONS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => update({ q: s })}
              style={{ "--d": `${200 + i * 60}ms` } as React.CSSProperties}
              className="reveal rounded-full border border-line bg-white/80 px-3 py-1.5 text-[13px] text-ink/80 backdrop-blur transition hover:-translate-y-0.5 hover:border-spark hover:text-spark"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Subject pills: one row that scrolls sideways */}
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-40px),transparent)] sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2 pr-10">
          <Pill on={!subject} onClick={() => update({ subject: "" })}>
            All subjects
          </Pill>
          {facets.subjects.map((s) => (
            <Pill key={s} on={subject === s} onClick={() => update({ subject: subject === s ? "" : s })}>
              {s}
            </Pill>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select label="Skill" value={params.get("skill") ?? ""} onChange={(v) => update({ skill: v })} options={facets.skills.map((s) => [s, s])} />
        <Select label="Grade" value={params.get("grade") ?? ""} onChange={(v) => update({ grade: v })} options={facets.grades.map((g) => [String(g), `Grade ${g}`])} />
        <Select
          label="Work"
          value={params.get("kind") ?? ""}
          onChange={(v) => update({ kind: v })}
          options={[
            ["research", "Has research"],
            ["project", "Has projects"],
          ]}
        />
        {active && (
          <button type="button" onClick={() => start(() => router.replace("/#results", { scroll: false }))} className="btn-ghost pop-in px-3 text-sm text-spark">
            ✕ Clear all
          </button>
        )}
      </div>
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition duration-200 ${
        on ? "bg-ink text-white shadow-md shadow-ink/20" : "border border-line bg-white text-ink/80 hover:border-spark/50 hover:text-spark"
      }`}
    >
      {children}
    </button>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <label className={`relative inline-flex items-center rounded-full border bg-white text-sm transition hover:border-spark/50 ${value ? "border-spark bg-lavender text-spark" : "border-line text-ink"}`}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="cursor-pointer appearance-none rounded-full bg-transparent py-2 pr-8 pl-4 font-medium outline-none">
        <option value="">{label}: all</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3 h-4 w-4" aria-hidden="true">
        <path d="M5.5 7.5l4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    </label>
  );
}
