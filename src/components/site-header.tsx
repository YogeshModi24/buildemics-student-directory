import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Buildemics Student Directory home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <Link href="/" className="btn-ghost hidden px-3 sm:inline-flex">
            Directory
          </Link>
          {user?.isAdmin && (
            <Link href="/admin" className="btn-ghost px-3">
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link href="/profile" className="btn-primary px-4 whitespace-nowrap">
                My profile
              </Link>
              <form action={logout}>
                <button className="btn-ghost px-2 whitespace-nowrap text-muted sm:px-3" type="submit">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost px-2 whitespace-nowrap sm:px-3">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary px-4 whitespace-nowrap">
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Create profile</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
