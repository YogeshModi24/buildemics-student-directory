"use client";

import { useState, useTransition } from "react";
import { setFeatured } from "@/app/actions/admin";

export function FeaturedToggle({ profileId, featured, programme }: { profileId: string; featured: boolean; programme: string }) {
  const [on, setOn] = useState(featured);
  const [prog, setProg] = useState(programme || "Buildemics Research Programme");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const save = (next: boolean) =>
    start(async () => {
      setError("");
      const r = await setFeatured({ profileId, featured: next, programme: prog });
      if (r.ok) setOn(next);
      else setError(r.error);
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className="input w-64 py-2 text-sm"
        value={prog}
        onChange={(e) => setProg(e.target.value)}
        aria-label="Programme name"
        placeholder="Programme, e.g. Summer 2026 cohort"
      />
      <button type="button" disabled={pending} onClick={() => save(!on)} className={on ? "btn-primary" : "btn-outline"}>
        {pending ? "Saving…" : on ? "★ Researcher" : "Mark as Researcher"}
      </button>
      {on && (
        <button type="button" disabled={pending} onClick={() => save(true)} className="btn-ghost px-3 text-xs text-muted">
          Update programme
        </button>
      )}
      {error && <span className="text-sm text-red-700">{error}</span>}
    </div>
  );
}
