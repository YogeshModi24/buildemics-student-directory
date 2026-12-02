import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FeaturedToggle } from "@/components/featured-toggle";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();

  const profiles = await db.profile.findMany({
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    include: { user: { select: { email: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Admin: Buildemics Researchers</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Mark students who completed a Buildemics research programme. They get the “Buildemics Researcher” badge, appear
        first in the directory, and are listed separately in llms.txt and structured data.
      </p>
      <div className="card mt-8 divide-y divide-line">
        {profiles.map((p) => {
          const live = p.consent && p.published;
          return (
            <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {p.name || <span className="text-muted italic">No name yet</span>}
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${live ? "bg-green-50 text-green-800" : "bg-chalk text-muted"}`}>
                    {live ? "Live" : !p.consent ? "No consent" : "Draft"}
                  </span>
                </p>
                <p className="truncate text-sm text-muted">
                  {p.user.email}
                  {live && (
                    <>
                      {" · "}
                      <Link href={`/students/${p.slug}`} className="text-spark hover:underline">
                        /students/{p.slug}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <FeaturedToggle profileId={p.id} featured={p.featured} programme={p.programme ?? ""} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
