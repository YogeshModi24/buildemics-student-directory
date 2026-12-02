export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="hero-glow min-h-[calc(100dvh-4rem)] px-4 py-12 sm:py-20">
      <div className="mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <h1 className="text-4xl leading-tight font-bold tracking-tight">
            Your research deserves <span className="text-spark">a page of its own.</span>
          </h1>
          <ol className="mt-8 space-y-4 text-muted">
            {[
              ["Upload", "Your resume (PDF), project files, links or a few lines about what you built."],
              ["Review", "AI drafts your profile card. You edit every word before anything is public."],
              ["Publish", "Opt in to the directory. Switch it off any time, or hide your school or email."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lavender text-sm font-bold text-spark">{i + 1}</span>
                <span>
                  <span className="font-semibold text-ink">{t}.</span> {d}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="card mx-auto w-full max-w-md p-7 shadow-xl shadow-spark/5 sm:p-9">
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
          <p className="mt-1.5 mb-6 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
