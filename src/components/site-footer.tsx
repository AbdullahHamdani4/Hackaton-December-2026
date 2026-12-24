import Link from "next/link";
import { Logo } from "./site-header";

const cols = [
  { t: "Kitchens", l: [["/discover", "Discover kitchens"], ["/campaigns/request", "Feed people via a restaurant"]] },
  { t: "Give", l: [["/campaigns", "Sponsor a meal"], ["/rescue", "Food rescue"]] },
  { t: "Platform", l: [["/for-business", "For kitchens"], ["/login", "Sign in"]] },
];

export function SiteFooter() {
  return (
    <footer className="mt-28 bg-ink text-white">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo invert />
          <p className="display mt-6 max-w-xs text-[34px] text-white/90">Every meal counts. Every contribution matters.</p>
        </div>
        {cols.map((c) => (
          <div key={c.t}>
            <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-white/40">{c.t}</p>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {c.l.map(([h, l]) => (
                <li key={h}>
                  <Link href={h} className="text-white/75 hover:text-white">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1240px] px-5 py-6 text-[12px] leading-relaxed text-white/45 md:px-8">
          Made in Karachi. Listings are compiled from public sources and marked “Unclaimed” until the owner joins. Payments are by bank
          transfer and verified by FOODGRID. Photography: Unsplash.
        </p>
      </div>
    </footer>
  );
}
