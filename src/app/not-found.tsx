import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-sm font-semibold text-spark">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">This page isn’t here</h1>
      <p className="mt-3 text-muted">The profile may be private, or the student may have removed it from the directory.</p>
      <Link href="/" className="btn-primary mt-8">
        Browse the directory
      </Link>
    </div>
  );
}
