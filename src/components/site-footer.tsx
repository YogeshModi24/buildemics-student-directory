import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-sm text-muted">
            Buildemics pairs school students with PhD mentors for real research projects. Every profile here is
            published by the student, with their consent, and can be hidden at any time.
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm" aria-label="Footer">
          <Link href="/" className="text-muted hover:text-spark">Directory</Link>
          <Link href="/signup" className="text-muted hover:text-spark">Create your profile</Link>
          <a href="https://buildemics.com" className="text-muted hover:text-spark">buildemics.com</a>
          <Link href="/llms.txt" className="text-muted hover:text-spark">llms.txt</Link>
          <Link href="/sitemap.xml" className="text-muted hover:text-spark">Sitemap</Link>
          <Link href="/privacy" className="text-muted hover:text-spark">Privacy & consent</Link>
        </nav>
      </div>
    </footer>
  );
}
