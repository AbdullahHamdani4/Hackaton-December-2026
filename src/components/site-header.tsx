import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { SignOutButton } from "./sign-out";

const nav = [
  { href: "/discover", label: "Discover" },
  { href: "/catering", label: "Catering agent" },
  { href: "/campaigns", label: "Sponsor a meal" },
  { href: "/rescue", label: "Food rescue" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="FOODGRID home">
      <span className="grid grid-cols-2 gap-[2px]" aria-hidden>
        <span className="size-[7px] bg-ink" />
        <span className="size-[7px] bg-ink" />
        <span className="size-[7px] bg-ink" />
        <span className="size-[7px] bg-chili" />
      </span>
      <span className="num text-[13px] font-semibold tracking-[0.18em]">FOODGRID</span>
    </Link>
  );
}

export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between px-5 md:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 text-[14px] text-ink-2 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="link-u hover:text-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-[14px]">
          <Link href="/for-business" className="hidden text-ink-2 hover:text-ink sm:block">
            For business
          </Link>
          {user ? (
            <>
              {user.isAdmin && (
                <Link href="/admin" className="text-[13px] text-ink-2 hover:text-ink">
                  Admin
                </Link>
              )}
              <span
                className="grid size-8 place-items-center rounded-full bg-ink text-[12px] font-medium uppercase text-paper"
                title={user.email ?? undefined}
              >
                {(user.name ?? user.email ?? "?").slice(0, 1)}
              </span>
              <SignOutButton />
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-ink px-3.5 py-1.5 text-[13px] hover:bg-ink hover:text-paper transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-line px-5 py-2 text-[13px] text-ink-2 md:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
