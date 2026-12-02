"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  deleteProfileData,
  publish,
  savePrivacy,
  saveDraft,
  setConsent,
  unpublish,
} from "@/app/actions/profile";
import { SUBJECTS, type PrivacySettings, type ProfileDraft, type ProjectItem } from "@/lib/profile";
import { StudentCard } from "@/components/student-card";
import { confetti } from "@/components/motion";

type Initial = {
  draft: ProfileDraft;
  slug: string;
  consent: boolean;
  published: boolean;
  everPublished: boolean;
  featured: boolean;
  programme: string | null;
  aiNotes: string[];
  aiGeneratedAt: string | null;
  sourceFiles: string[];
  privacy: PrivacySettings;
  updatedAt: string;
};

const EMPTY_PROJECT: ProjectItem = { title: "", kind: "project", description: "", role: "", year: "", url: "", mentor: "", skills: [] };

export function ProfileStudio({ initial, accountEmail, aiReady }: { initial: Initial; accountEmail: string; aiReady: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial.draft);
  const [saved, setSaved] = useState(JSON.stringify(initial.draft));
  const [privacy, setPrivacy] = useState(initial.privacy);
  const [consent, setConsentState] = useState(initial.consent);
  const [published, setPublished] = useState(initial.published);
  const [notes, setNotes] = useState(initial.aiNotes);
  const [toast, setToast] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [generating, setGenerating] = useState(false);
  const [genCount, setGenCount] = useState(0);
  const dirty = JSON.stringify(draft) !== saved;
  const hasContent = Boolean(draft.name || draft.headline || draft.projects.length);
  const live = consent && published;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof ProfileDraft>(k: K, v: ProfileDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function run(fn: () => Promise<{ ok: boolean; error?: string; slug?: string }>, okText: string, after?: (r: { slug?: string }) => void) {
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setToast({ kind: "ok", text: okText });
        after?.(r);
        router.refresh();
      } else setToast({ kind: "error", text: r.error ?? "Something went wrong" });
    });
  }

  const save = () => run(() => saveDraft(draft), "Profile saved", () => setSaved(JSON.stringify(draft)));

  async function saveThenPublish() {
    if (dirty) {
      const r = await saveDraft(draft);
      if (!r.ok) return setToast({ kind: "error", text: r.error });
      setSaved(JSON.stringify(draft));
    }
    run(publish, "Published! Your card is live in the directory.", () => {
      setPublished(true);
      confetti();
    });
  }

  const preview = useMemo(
    () => ({
      slug: initial.slug,
      name: draft.name || "Your name",
      headline: draft.headline || "Your one-line headline appears here",
      about: draft.about,
      school: privacy.showSchool ? draft.school || null : null,
      grade: privacy.showGrade ? draft.grade : null,
      location: privacy.showLocation ? draft.location || null : null,
      email: privacy.showEmail ? draft.email || null : null,
      skills: draft.skills,
      subjects: draft.subjects,
      projects: draft.projects,
      links: draft.links,
      featured: initial.featured,
      programme: initial.programme,
      publishedAt: null,
      updatedAt: new Date(),
    }),
    [draft, privacy, initial.slug, initial.featured, initial.programme],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Signed in as {accountEmail}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">My profile</h1>
        </div>
        <StatusPill consent={consent} published={published} slug={initial.slug} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {/* STEP 1: CONSENT */}
          <Step n={1} title="Directory consent" done={consent}>
            <label className="flex cursor-pointer items-start gap-4">
              <Switch
                checked={consent}
                disabled={pending}
                onChange={(v) => {
                  setConsentState(v);
                  run(() => setConsent(v), v ? "Consent given. You can publish when ready." : "Consent withdrawn. Your profile is hidden from the directory.");
                }}
                label="Show my profile in the Buildemics public directory"
              />
              <span>
                <span className="block font-semibold">Show my profile in the Buildemics public directory.</span>
                <span className="mt-1 block text-sm text-muted">
                  Nothing is public without this. When it is on and you publish, your card, profile page and the details you
                  choose below can be seen by anyone, including search engines and AI assistants. Turn it off at any time and
                  your profile disappears from the directory, sitemap and llms.txt straight away.
                </span>
              </span>
            </label>
          </Step>

          {/* STEP 2: UPLOAD + AI */}
          <Step n={2} title="Upload your resume or projects" done={Boolean(initial.aiGeneratedAt)}>
            <UploadPanel
              aiReady={aiReady}
              hasContent={hasContent}
              lastSources={initial.sourceFiles}
              onBusy={setGenerating}
              onDraft={(d, n) => {
                setGenCount((c) => c + 1);
                setDraft(d);
                setSaved(JSON.stringify(d));
                setNotes(n);
                setToast({ kind: "ok", text: "Draft ready. Review it below." });
                router.refresh();
                setTimeout(() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth" }), 100);
              }}
              onError={(text) => setToast({ kind: "error", text })}
            />
          </Step>

          {/* STEP 3: REVIEW */}
          <Step n={3} title="Review and edit your card" id="review" done={hasContent && !dirty}>
            {notes.length > 0 && (
              <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold">The AI flagged a few things to check</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            {/* Remounts after each AI draft so the filled fields flash once */}
            <div key={genCount} className={genCount ? "ai-flash" : ""}>
              <Editor draft={draft} set={set} />
            </div>
          </Step>

          {/* PRIVACY */}
          <Step n={4} title="Choose what is public" done>
            <p className="mb-4 text-sm text-muted">Hidden details never appear on your card, profile page, search results, structured data or llms.txt.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["showSchool", "School name"],
                  ["showGrade", "Grade"],
                  ["showLocation", "City"],
                  ["showEmail", "Contact email"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
                  <span className="text-sm font-medium">{label}</span>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    {privacy[k] ? "Public" : "Hidden"}
                    <Switch
                      checked={privacy[k]}
                      disabled={pending}
                      label={`Show ${label}`}
                      onChange={(v) => {
                        const next = { ...privacy, [k]: v };
                        setPrivacy(next);
                        run(() => savePrivacy(next), `${label} ${v ? "shown" : "hidden"}`);
                      }}
                    />
                  </span>
                </label>
              ))}
            </div>
          </Step>

          <details className="rounded-2xl border border-line bg-white p-5 text-sm">
            <summary className="cursor-pointer font-medium text-muted">Delete my profile data</summary>
            <p className="mt-3 text-muted">Clears your card, hides it from the directory and withdraws consent. Your login stays so you can start again.</p>
            <button
              type="button"
              className="btn mt-3 border border-red-200 bg-white text-red-700 hover:bg-red-50"
              disabled={pending}
              onClick={() => {
                if (!confirm("Delete all profile data? This cannot be undone.")) return;
                run(deleteProfileData, "Profile data deleted", () => {
                  setConsentState(false);
                  setPublished(false);
                  setNotes([]);
                  const empty = { ...draft, name: "", headline: "", about: "", school: "", grade: null, location: "", skills: [], subjects: [], projects: [], links: [] };
                  setDraft(empty);
                  setSaved(JSON.stringify(empty));
                });
              }}
            >
              Delete profile data
            </button>
          </details>
        </div>

        {/* PREVIEW + PUBLISH */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Strength draft={draft} />
          <div>
            <p className="mb-3 flex items-center justify-between text-sm font-semibold text-muted">
              Card preview <span className="text-xs font-normal">Updates as you type</span>
            </p>
            <div className="pointer-events-none relative">
              <div className={`transition duration-500 ${generating ? "scale-[0.98] opacity-30 blur-[2px]" : ""}`}>
                <StudentCard p={preview} />
              </div>
              {generating && <SkeletonCard />}
            </div>
          </div>
          <div className="card space-y-3 p-5">
            {live ? (
              <>
                <p className="text-sm">
                  Your card is <span className="font-semibold text-green-700">live</span>. Saved edits update it right away.
                </p>
                <Link href={`/students/${initial.slug}`} className="btn-outline w-full" target="_blank">
                  View public profile ↗
                </Link>
                <button type="button" onClick={() => run(unpublish, "Unpublished. Your card is hidden.", () => setPublished(false))} disabled={pending} className="btn-ghost w-full text-muted">
                  Unpublish
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">
                  {!consent
                    ? "Turn on directory consent (step 1) to publish."
                    : !draft.name || !draft.headline
                      ? "Add your name and headline to publish."
                      : published
                        ? "Published, but hidden because consent is off."
                        : "Happy with it? Publish to add your card to the directory."}
                </p>
                <button type="button" onClick={saveThenPublish} disabled={pending || !consent || !draft.name || !draft.headline} className="btn-primary w-full py-3">
                  {initial.everPublished ? "Publish again" : "Publish to directory"}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Sticky save bar */}
      <div className={`fixed inset-x-0 bottom-0 z-30 transition ${dirty ? "translate-y-0" : "translate-y-full"}`}>
        <div className="mx-auto mb-4 flex max-w-xl items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-3 text-white shadow-2xl">
          <span className="text-sm">You have unsaved changes</span>
          <div className="flex gap-2">
            <button type="button" className="btn px-3 text-white/70 hover:text-white" onClick={() => setDraft(JSON.parse(saved))}>
              Discard
            </button>
            <button type="button" className="btn bg-white text-spark hover:bg-lavender" onClick={save} disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div role="status" className="fixed top-20 left-1/2 z-50 -translate-x-1/2">
          <div
            key={toast.text}
            className={`pop-in flex items-center gap-2.5 rounded-full py-2.5 pr-5 pl-2.5 text-sm font-medium shadow-[0_18px_40px_-12px_rgb(37_40_41/0.45)] ${toast.kind === "ok" ? "bg-ink text-white" : "bg-red-600 text-white"}`}
          >
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${toast.kind === "ok" ? "bg-green-500" : "bg-white/20"}`}>
              {toast.kind === "ok" ? "✓" : "!"}
            </span>
            {toast.text}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({ consent, published, slug }: { consent: boolean; published: boolean; slug: string }) {
  const live = consent && published;
  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${live ? "bg-green-50 text-green-800" : "bg-white text-muted ring-1 ring-line"}`}>
      <span className={`h-2 w-2 rounded-full ${live ? "bg-green-600" : "bg-muted/40"}`} />
      {live ? (
        <>
          Live at{" "}
          <Link href={`/students/${slug}`} className="underline">
            /students/{slug}
          </Link>
        </>
      ) : published ? (
        "Hidden (consent is off)"
      ) : (
        "Private draft: not in the directory"
      )}
    </div>
  );
}

function Step({ n, title, done, id, children }: { n: number; title: string; done?: boolean; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 sm:p-7" aria-labelledby={`step-${n}`}>
      <div className="mb-5 flex items-center gap-3">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-spark text-white" : "bg-lavender text-spark"}`}>
          {done ? "✓" : n}
        </span>
        <h2 id={`step-${n}`} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        onChange(!checked);
      }}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${checked ? "bg-spark" : "bg-line"} disabled:opacity-60`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${checked ? "translate-x-6" : "translate-x-1"}`} />
    </button>
  );
}

// ---------------- Upload ----------------

const STAGES = ["Reading your files…", "Finding your research and projects…", "Writing your headline and summary…", "Tidying skills and links…"];

function UploadPanel({
  aiReady,
  hasContent,
  lastSources,
  onBusy,
  onDraft,
  onError,
}: {
  aiReady: boolean;
  hasContent: boolean;
  lastSources: string[];
  onBusy: (busy: boolean) => void;
  onDraft: (d: ProfileDraft, notes: string[]) => void;
  onError: (msg: string) => void;
}) {
  const [resume, setResume] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [drag, setDrag] = useState(false);
  const resumeInput = useRef<HTMLInputElement>(null);
  const total = (resume?.size ?? 0) + files.reduce((s, f) => s + f.size, 0);
  const tooBig = total > 4 * 1024 * 1024;
  const empty = !resume && !files.length && !links.trim() && !notes.trim();

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 3500);
    return () => clearInterval(t);
  }, [busy]);

  async function generate() {
    if (hasContent && !confirm("Replace your current card with a new AI draft? Unsaved edits will be lost.")) return;
    setStage(0);
    setBusy(true);
    onBusy(true);
    try {
      const fd = new FormData();
      if (resume) fd.append("resume", resume);
      files.forEach((f) => fd.append("projectFiles", f));
      fd.append("links", links);
      fd.append("notes", notes);
      const res = await fetch("/api/profile/generate", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({ error: "The server returned an unexpected response." }));
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      onDraft(data.draft, data.notes ?? []);
    } catch (e) {
      onError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) setResume(f);
        }}
        onClick={() => resumeInput.current?.click()}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition duration-300 ${drag ? "scale-[1.01] border-spark bg-lavender shadow-[0_0_0_6px_rgb(92_31_208/0.08)]" : resume ? "border-spark/60 bg-lavender/70" : "border-lilac/60 bg-lavender/40 hover:border-spark hover:bg-lavender/70"}`}
      >
        <input
          ref={resumeInput}
          type="file"
          accept="application/pdf"
          className="sr-only"
          aria-label="Upload resume PDF"
          onChange={(e) => setResume(e.target.files?.[0] ?? null)}
        />
        <span className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-spark shadow-md shadow-spark/10 transition duration-300 group-hover:-translate-y-1 ${drag ? "-translate-y-1.5 scale-110" : ""}`}>
          {resume ? (
            <span className="text-[11px] font-black tracking-wide text-spark">PDF</span>
          ) : (
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        {resume ? (
          <p className="pop-in mt-3 font-semibold text-deep">
            {resume.name} <span className="font-normal text-muted">({Math.round(resume.size / 1024)} KB)</span>
            <span className="mt-1 block text-xs font-normal text-muted">Click to choose a different file</span>
          </p>
        ) : (
          <>
            <p className="mt-3 font-semibold">Drop your resume here, or click to choose</p>
            <p className="text-sm text-muted">PDF. Messy, scanned or two-column is fine.</p>
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="projectFiles">
            Project files <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="projectFiles"
            type="file"
            multiple
            accept="application/pdf,image/png,image/jpeg,image/webp,text/plain,.md"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 5))}
            className="input file:mr-3 file:rounded-full file:border-0 file:bg-lavender file:px-3 file:py-1 file:text-sm file:font-medium file:text-spark"
          />
          <p className="mt-1 text-xs text-muted">Papers, posters, screenshots, reports (up to 5).</p>
        </div>
        <div>
          <label className="label" htmlFor="links">
            Project links <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea id="links" rows={3} value={links} onChange={(e) => setLinks(e.target.value)} className="input" placeholder={"github.com/you/project\nyour-portfolio.com"} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="notes">
          Describe your projects <span className="font-normal text-muted">(optional, or instead of a resume)</span>
        </label>
        <textarea
          id="notes"
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="input"
          placeholder="e.g. I'm in Grade 10 at DPS Bangalore. With my Buildemics mentor I studied how microplastics affect lake water quality and built a low-cost sensor…"
        />
      </div>

      {tooBig && <p className="text-sm text-red-700">Files add up to more than 4 MB. Remove some or upload smaller ones.</p>}
      {!aiReady && <p className="text-sm text-red-700">AI is not configured on this server yet. You can still fill in your card by hand below.</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generate}
          disabled={busy || empty || tooBig || !aiReady}
          className="btn-primary relative overflow-hidden bg-gradient-to-r from-spark via-[#7a3ff0] to-deep bg-[length:200%_100%] px-6 py-3 transition-[background-position] duration-700 hover:bg-[position:100%_0]"
        >
          {busy ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Building your card…
            </>
          ) : (
            <>✨ Generate my profile with AI</>
          )}
        </button>
        {lastSources.length > 0 && !busy && (
          <span className="text-xs text-muted">Last draft built from: {lastSources.slice(0, 3).join(", ")}</span>
        )}
      </div>
      {busy && (
        <div className="pop-in rounded-2xl border border-lilac/50 bg-gradient-to-br from-lavender to-white p-4" aria-live="polite">
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-gradient-to-r from-lilac via-spark to-deep transition-all duration-[3000ms] ease-out"
              style={{ width: `${Math.min(92, ((stage + 1) / STAGES.length) * 90)}%` }}
            />
          </div>
          <ol className="space-y-2 text-sm">
            {STAGES.map((label, i) => (
              <li key={label} className={`flex items-center gap-2.5 transition ${i > stage ? "text-muted/60" : "text-ink"}`}>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    i < stage ? "bg-spark text-white" : i === stage ? "border-2 border-spark/30 border-t-spark animate-spin" : "border border-line"
                  }`}
                >
                  {i < stage ? "✓" : ""}
                </span>
                {label}
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="text-xs text-muted">Files are read once to draft your card and are not stored. The AI only uses what is in your files; you can edit everything before publishing.</p>
    </div>
  );
}

// ---------------- Editor ----------------

function Editor({ draft, set }: { draft: ProfileDraft; set: <K extends keyof ProfileDraft>(k: K, v: ProfileDraft[K]) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required>
          <input className="input" value={draft.name} maxLength={100} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Grade">
          <select className="input" value={draft.grade ?? ""} onChange={(e) => set("grade", e.target.value ? Number(e.target.value) : null)}>
            <option value="">Not set</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Headline" required hint={`${draft.headline.length}/160 · one specific line about what you work on`}>
        <input className="input" value={draft.headline} maxLength={160} onChange={(e) => set("headline", e.target.value)} />
      </Field>
      <Field label="About" hint={`${draft.about.length}/1500`}>
        <textarea className="input" rows={4} value={draft.about} maxLength={1500} onChange={(e) => set("about", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="School">
          <input className="input" value={draft.school} maxLength={160} onChange={(e) => set("school", e.target.value)} />
        </Field>
        <Field label="City">
          <input className="input" value={draft.location} maxLength={100} onChange={(e) => set("location", e.target.value)} placeholder="Bengaluru, India" />
        </Field>
        <Field label="Contact email">
          <input className="input" type="email" value={draft.email} maxLength={160} onChange={(e) => set("email", e.target.value)} />
        </Field>
      </div>

      <Field group label="Subjects" hint="Pick up to 6. Used for the directory filter.">
        <div className="flex flex-wrap gap-1.5">
          {SUBJECTS.map((s) => {
            const on = draft.subjects.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => set("subjects", on ? draft.subjects.filter((x) => x !== s) : draft.subjects.length < 6 ? [...draft.subjects, s] : draft.subjects)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${on ? "border-spark bg-spark text-white" : "border-line bg-white text-ink hover:border-spark"}`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </Field>

      <Field group label="Skills" hint="Press Enter or comma to add.">
        <TagInput value={draft.skills} onChange={(v) => set("skills", v)} max={30} />
      </Field>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="label mb-0">Research & projects</p>
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => set("projects", [...draft.projects, { ...EMPTY_PROJECT }])} disabled={draft.projects.length >= 15}>
            + Add
          </button>
        </div>
        {draft.projects.length === 0 && <p className="rounded-xl bg-chalk p-4 text-sm text-muted">No research or projects yet. Generate with AI or add one.</p>}
        <ol className="space-y-3">
          {draft.projects.map((p, i) => (
            <ProjectEditor
              key={i}
              p={p}
              index={i}
              count={draft.projects.length}
              onChange={(np) => set("projects", draft.projects.map((x, j) => (j === i ? np : x)))}
              onRemove={() => set("projects", draft.projects.filter((_, j) => j !== i))}
              onMove={(dir) => {
                const arr = [...draft.projects];
                const j = i + dir;
                [arr[i], arr[j]] = [arr[j]!, arr[i]!];
                set("projects", arr);
              }}
            />
          ))}
        </ol>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="label mb-0">Links</p>
          <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => set("links", [...draft.links, { label: "", url: "" }])} disabled={draft.links.length >= 10}>
            + Add link
          </button>
        </div>
        <ul className="space-y-2">
          {draft.links.map((l, i) => (
            <li key={i} className="flex gap-2">
              <input className="input w-32 shrink-0 sm:w-40" placeholder="GitHub" value={l.label} onChange={(e) => set("links", draft.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Link label" />
              <input className="input" placeholder="https://" value={l.url} onChange={(e) => set("links", draft.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} aria-label="Link URL" />
              <button type="button" className="btn-ghost px-3 text-muted" aria-label="Remove link" onClick={() => set("links", draft.links.filter((_, j) => j !== i))}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ProjectEditor({
  p,
  index,
  count,
  onChange,
  onRemove,
  onMove,
}: {
  p: ProjectItem;
  index: number;
  count: number;
  onChange: (p: ProjectItem) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(!p.title);
  const upd = <K extends keyof ProjectItem>(k: K, v: ProjectItem[K]) => onChange({ ...p, [k]: v });
  return (
    <li className="rounded-2xl border border-line bg-chalk/60">
      <div className="flex items-center gap-2 p-3">
        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${p.kind === "research" ? "bg-spark/10 text-spark" : "bg-white text-muted"}`}>{p.kind}</span>
        <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-medium" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {p.title || "Untitled"}
        </button>
        <button type="button" className="px-1.5 text-muted disabled:opacity-30" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up">
          ↑
        </button>
        <button type="button" className="px-1.5 text-muted disabled:opacity-30" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Move down">
          ↓
        </button>
        <button type="button" className="px-1.5 text-sm font-medium text-spark" onClick={() => setOpen((o) => !o)}>
          {open ? "Done" : "Edit"}
        </button>
        <button type="button" className="px-1.5 text-muted hover:text-red-600" onClick={onRemove} aria-label="Remove">
          ✕
        </button>
      </div>
      {open && (
        <div className="space-y-3 border-t border-line p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <Field label="Title">
              <input className="input" value={p.title} maxLength={160} onChange={(e) => upd("title", e.target.value)} />
            </Field>
            <Field label="Type">
              <select className="input" value={p.kind} onChange={(e) => upd("kind", e.target.value as ProjectItem["kind"])}>
                <option value="research">Research</option>
                <option value="project">Project</option>
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea className="input" rows={3} value={p.description} maxLength={1200} onChange={(e) => upd("description", e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Role">
              <input className="input" value={p.role} maxLength={120} onChange={(e) => upd("role", e.target.value)} />
            </Field>
            <Field label="Year">
              <input className="input" value={p.year} maxLength={20} onChange={(e) => upd("year", e.target.value)} />
            </Field>
            <Field label="Mentor">
              <input className="input" value={p.mentor} maxLength={160} onChange={(e) => upd("mentor", e.target.value)} placeholder="PhD mentor, IISc" />
            </Field>
          </div>
          <Field label="Link">
            <input className="input" value={p.url} maxLength={500} onChange={(e) => upd("url", e.target.value)} placeholder="https://" />
          </Field>
          <Field group label="Skills used">
            <TagInput value={p.skills} onChange={(v) => upd("skills", v)} max={12} />
          </Field>
        </div>
      )}
    </li>
  );
}

function TagInput({ value, onChange, max }: { value: string[]; onChange: (v: string[]) => void; max: number }) {
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p.slice(0, 40));
    onChange(next);
    setText("");
  };
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-white p-2 focus-within:border-spark focus-within:ring-4 focus-within:ring-spark/10">
      {value.map((s) => (
        <span key={s} className="chip gap-1">
          {s}
          <button type="button" aria-label={`Remove ${s}`} className="text-deep/60 hover:text-deep" onClick={() => onChange(value.filter((x) => x !== s))}>
            ✕
          </button>
        </span>
      ))}
      <input
        value={text}
        onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => text && add(text)}
        className="min-w-[8rem] flex-1 bg-transparent px-1 py-1 text-sm outline-none"
        placeholder={value.length >= max ? "" : "Add a skill"}
        aria-label="Add skill"
      />
    </div>
  );
}

function Field({ label, hint, required, group, children }: { label: string; hint?: string; required?: boolean; group?: boolean; children: React.ReactNode }) {
  // Groups of buttons (subjects, tags) must not sit inside a <label>, or clicking the label would press the first button.
  const Tag = group ? "div" : "label";
  return (
    <Tag className="block">
      <span className="label">
        {label}
        {required && <span className="text-spark"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </Tag>
  );
}

// ---------------- Profile strength + skeleton ----------------

function Strength({ draft }: { draft: ProfileDraft }) {
  const checks: [boolean, string][] = [
    [Boolean(draft.name), "Name"],
    [draft.headline.length >= 30, "A specific headline"],
    [draft.about.length >= 80, "An about section"],
    [Boolean(draft.grade && draft.school), "School and grade"],
    [draft.subjects.length > 0, "Subjects"],
    [draft.skills.length >= 5, "At least 5 skills"],
    [draft.projects.some((p) => p.kind === "research"), "A research project"],
    [draft.projects.length >= 2, "Two or more projects"],
    [draft.links.length > 0, "A link (GitHub, portfolio…)"],
  ];
  const done = checks.filter(([ok]) => ok).length;
  const pct = Math.round((done / checks.length) * 100);
  const next = checks.find(([ok]) => !ok)?.[1];
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <div className="card flex items-center gap-4 p-4">
      <svg viewBox="0 0 56 56" className="h-14 w-14 shrink-0 -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="strength" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#BA8CEE" />
            <stop offset="1" stopColor="#2F1AA3" />
          </linearGradient>
        </defs>
        <circle cx="28" cy="28" r={r} fill="none" stroke="#F4F2FF" strokeWidth="6" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="url(#strength)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-semibold">
          Profile strength <span className="text-spark">{pct}%</span>
        </p>
        <p className="truncate text-xs text-muted">{next ? `Next: add ${next.toLowerCase()}` : "Looking great. Ready to publish!"}</p>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="absolute inset-0 flex flex-col rounded-2xl border border-lilac/50 bg-white/80 p-5 backdrop-blur-sm">
      <div className="flex items-center gap-3.5">
        <div className="shimmer h-14 w-14 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <div className="shimmer h-4 w-2/3 rounded" />
          <div className="shimmer h-3 w-1/2 rounded" />
        </div>
      </div>
      <div className="shimmer mt-5 h-3 w-full rounded" />
      <div className="shimmer mt-2 h-3 w-4/5 rounded" />
      <div className="mt-4 flex gap-1.5">
        <div className="shimmer h-6 w-16 rounded-full" />
        <div className="shimmer h-6 w-20 rounded-full" />
        <div className="shimmer h-6 w-14 rounded-full" />
      </div>
      <p className="mt-auto pt-4 text-center text-xs font-medium text-spark">AI is writing your card…</p>
    </div>
  );
}
