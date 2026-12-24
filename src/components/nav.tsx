"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";

export const navItems = [
  { href: "/discover", label: "Discover" },
  { href: "/rescue", label: "Leftovers" },
  { href: "/campaigns", label: "Feed people" },
  { href: "/catering", label: "Order with AI" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {navItems.map((n) => {
        const active = path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-2.5 py-2 text-[14px] transition-colors ${active ? "bg-surface text-ink shadow-soft" : "text-ink-2 hover:text-ink"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileMenu({ signedIn, isAdmin }: { signedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const links = [
    ...navItems,
    ...(signedIn ? [{ href: "/dashboard", label: "Dashboard" }, { href: "/chat", label: "Messages" }] : []),
    { href: "/for-business", label: "For kitchens" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        className="grid size-10 place-items-center rounded-full border border-line bg-surface md:hidden"
      >
        {open ? <X className="size-4" /> : <Menu className="size-4" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-x-0 top-16 bottom-0 z-50 bg-canvas px-5 pb-10 pt-4 md:hidden"
          >
            <nav className="flex flex-col" aria-label="Mobile">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="border-b border-line py-4 text-[22px] font-medium tracking-tight">
                  {l.label}
                </Link>
              ))}
            </nav>
            {!signedIn && (
              <Link href="/login" className="mt-8 block rounded-full bg-ink py-3.5 text-center text-[15px] font-medium text-white">
                Sign in
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
