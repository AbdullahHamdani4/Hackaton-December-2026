import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { NavLinks, MobileMenu } from "./nav";
import { SignOutButton } from "./sign-out";

export function Logo({ invert = false }: { invert?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="FOODGRID home">
      <span className="grid grid-cols-2 gap-[2.5px]" aria-hidden>
        <span className={`size-[7px] rounded-[1.5px] ${invert ? "bg-white" : "bg-ink"}`} />
        <span className={`size-[7px] rounded-[1.5px] ${invert ? "bg-white" : "bg-ink"}`} />
        <span className={`size-[7px] rounded-[1.5px] ${invert ? "bg-white" : "bg-ink"}`} />
        <span className="size-[7px] rounded-[1.5px] bg-chili" />
      </span>
      <span className={`text-[15px] font-semibold tracking-[-0.01em] ${invert ? "text-white" : "text-ink"}`}>foodgrid</span>
    </Link>
  );
}

export async function SiteHeader() {
  const user = await currentUser();
  const initial = (user?.name ?? user?.email ?? "?").slice(0, 1).toUpperCase();
  return (
    <header className="sticky top-0 z-40 whitespace-nowrap border-b border-line/70 bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5 md:px-8">
        <Logo />
        <NavLinks />
        <div className="ml-auto flex items-center gap-1">
          <Link href="/for-business" className="hidden rounded-full px-3 py-2 text-[14px] text-ink-2 hover:bg-canvas-2 hover:text-ink xl:block">
            For kitchens
          </Link>
          {user ? (
            <div className="hidden items-center gap-1 md:flex">
              <Link href="/chat" className="rounded-full px-3 py-2 text-[14px] text-ink-2 hover:bg-canvas-2 hover:text-ink">
                Messages
              </Link>
              <Link href="/dashboard" className="rounded-full px-3 py-2 text-[14px] text-ink-2 hover:bg-canvas-2 hover:text-ink">
                Dashboard
              </Link>
              {user.isAdmin && (
                <Link href="/admin" className="rounded-full px-3 py-2 text-[14px] text-ink-2 hover:bg-canvas-2 hover:text-ink">
                  Admin
                </Link>
              )}
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[12px] font-semibold text-white" title={user.email ?? undefined}>
                {initial}
              </span>
              <SignOutButton />
            </div>
          ) : (
            <Link href="/login" className="hidden rounded-full bg-ink px-4 py-2 text-[14px] font-medium text-white hover:bg-chili md:block transition-colors">
              Sign in
            </Link>
          )}
          <MobileMenu signedIn={!!user} isAdmin={!!user?.isAdmin} />
        </div>
      </div>
    </header>
  );
}
