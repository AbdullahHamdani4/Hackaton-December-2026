"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, X } from "lucide-react";

/**
 * Wrap any form. If the visitor isn't signed in, submitting opens a sign-in
 * popup instead and saves everything they typed; after signing in they come
 * back to the same page with their input restored.
 * `need` = "account" also requires a finished profile; "verified" requires a verified business/NGO.
 */
export function Gate({
  id,
  signedIn,
  blocked,
  children,
}: {
  id: string;
  signedIn: boolean;
  blocked?: { title: string; text: string; href: string; cta: string } | null;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const key = `fg-draft:${id}`;

  // restore saved input once signed in
  useEffect(() => {
    const raw = sessionStorage.getItem(key);
    if (!raw || !ref.current) return;
    try {
      const vals = JSON.parse(raw) as Record<string, string>;
      for (const [name, v] of Object.entries(vals)) {
        const el = ref.current.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[name="${CSS.escape(name)}"]`);
        if (!el || (el as HTMLInputElement).type === "hidden" || (el as HTMLInputElement).type === "file") continue;
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
        setter?.call(el, v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } catch {}
    if (signedIn) sessionStorage.removeItem(key);
  }, [key, signedIn]);

  const stop = !signedIn || !!blocked;

  return (
    <div
      ref={ref}
      onSubmitCapture={(e) => {
        if (!stop) return;
        e.preventDefault();
        e.stopPropagation();
        const fd = new FormData(e.target as HTMLFormElement);
        const vals: Record<string, string> = {};
        fd.forEach((v, k) => typeof v === "string" && (vals[k] = v));
        sessionStorage.setItem(key, JSON.stringify(vals));
        setOpen(true);
      }}
    >
      {children}
      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/40 p-5" role="dialog" aria-modal="true" onClick={() => setOpen(false)}>
          <div className="w-full max-w-sm rounded-[24px] bg-surface p-7 shadow-lift" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="float-right -mr-2 -mt-2 grid size-8 place-items-center rounded-full hover:bg-canvas">
              <X className="size-4" />
            </button>
            <LogIn className="size-6 text-chili" />
            <h2 className="mt-4 text-[22px] font-semibold tracking-tight">{blocked ? blocked.title : "Sign in to continue"}</h2>
            <p className="mt-2 text-[14px] text-ink-2">
              {blocked ? blocked.text : "Browsing is free. To send this you need an account — what you typed is saved and will be here when you come back."}
            </p>
            <Link
              href={blocked ? blocked.href : `/login?next=${encodeURIComponent(path)}`}
              className="mt-6 block rounded-full bg-chili py-3 text-center text-[15px] font-medium text-white hover:bg-chili-ink"
            >
              {blocked ? blocked.cta : "Sign in or create account"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
