"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

type Facets = { skills: string[]; subjects: string[]; grades: number[] };

export function DirectoryFilters({ facets }: { facets: Facets }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  function update(next: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    start(() => router.replace(`/?${sp.toString()}#directory`, { scroll: false }));
  }

  const active = ["q", "skill", "subject", "grade", "kind"].some((k) => params.get(k));

  return (
    <div className="space-y-3" aria-busy={pending}>
      <form
        role="search"
        action="/"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() });
        }}
        className="relative"
      >
        <label htmlFor="q" className="sr-only">
          Search students
        </label>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        <input
          id="q"
          name="q"
          key={params.get("q") ?? ""}
          defaultValue={params.get("q") ?? ""}
          placeholder='Try "students who did climate research" or "built a robot"'
          className="input h-14 rounded-2xl pr-28 pl-12 text-base shadow-sm"
          autoComplete="off"
        />
        <button type="submit" className="btn-primary absolute top-1/2 right-2 -translate-y-1/2">
          {pending ? "Searching…" : "Search"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Select label="Subject" value={params.get("subject") ?? ""} onChange={(v) => update({ subject: v })} options={facets.subjects.map((s) => [s, s])} />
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
          <button type="button" onClick={() => start(() => router.replace("/#directory", { scroll: false }))} className="btn-ghost px-3 text-sm text-spark">
            Clear all
          </button>
        )}
      </div>
    </div>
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
    <label className={`relative inline-flex items-center rounded-full border bg-white text-sm transition ${value ? "border-spark text-spark" : "border-line text-ink"}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none rounded-full bg-transparent py-2 pr-8 pl-4 font-medium outline-none"
      >
        <option value="">{label}: all</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3 h-4 w-4" fill="currentColor" aria-hidden="true">
        <path d="M5.5 7.5l4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    </label>
  );
}
