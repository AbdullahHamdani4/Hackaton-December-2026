import Link from "next/link";
import { Logo } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink bg-ink text-paper">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div className="space-y-4">
          <div className="[&_*]:!text-paper [&_.bg-ink]:!bg-paper">
            <Logo />
          </div>
          <p className="display max-w-xs text-3xl text-paper/90">
            Every meal counts. Every contribution matters.
          </p>
        </div>
        {[
          {
            t: "Eat",
            l: [
              ["/discover", "Discover food"],
              ["/catering", "Plan catering"],
            ],
          },
          {
            t: "Give",
            l: [
              ["/campaigns", "Sponsor a meal"],
              ["/rescue", "Food rescue"],
            ],
          },
          {
            t: "Platform",
            l: [
              ["/for-business", "For business"],
              ["/admin", "Admin centre"],
            ],
          },
        ].map((c) => (
          <div key={c.t}>
            <p className="eyebrow !text-paper/50">{c.t}</p>
            <ul className="mt-3 space-y-2 text-[14px]">
              {c.l.map(([h, l]) => (
                <li key={h}>
                  <Link href={h} className="link-u text-paper/85 hover:text-paper">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-paper/15">
        <p className="mx-auto max-w-[1240px] px-5 py-5 text-[12px] text-paper/50 md:px-8">
          Hackathon build · Karachi. Business listings are compiled from public sources and marked
          “Unclaimed” until the owner joins. Payments and contributions are simulated.
        </p>
      </div>
    </footer>
  );
}
