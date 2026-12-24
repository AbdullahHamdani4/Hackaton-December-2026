import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { businesses, typeLabel } from "@/lib/businesses";
import { campaigns, rescueListings } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function Home() {
  const featured = businesses.slice(0, 4);
  const liveCampaign = campaigns()[0];
  const funded = liveCampaign.fundedMeals;
  const pct = Math.min(100, Math.round((funded / liveCampaign.targetMeals) * 100));

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="grid-rule pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative mx-auto grid max-w-[1240px] gap-12 px-5 pb-20 pt-16 md:grid-cols-12 md:px-8 md:pt-24">
          <div className="md:col-span-7">
            <p className="eyebrow">Karachi · food, catering & giving</p>
            <h1 className="display mt-6 text-[64px] md:text-[104px]">
              Every meal
              <br />
              <em className="text-chili">counts.</em>
            </h1>
            <p className="mt-8 max-w-lg text-[17px] leading-relaxed text-ink-2">
              FOODGRID connects Karachi&apos;s kitchens — restaurants, caterers and home chefs — with
              the people who feed families, events and communities.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                href="/catering"
                className="group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[15px] text-paper hover:bg-chili transition-colors"
              >
                Plan catering with AI
                <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <Link
                href="/discover"
                className="inline-flex items-center gap-2 rounded-full border border-ink px-5 py-3 text-[15px] hover:bg-ink hover:text-paper transition-colors"
              >
                Discover kitchens
              </Link>
            </div>
          </div>

          {/* Ledger card */}
          <div className="md:col-span-5 md:pt-6">
            <div className="border border-ink bg-card shadow-[6px_6px_0_0_var(--ink)]">
              <div className="flex items-center justify-between border-b border-ink px-5 py-3">
                <span className="eyebrow !text-ink">Today on the grid</span>
                <span className="num text-[11px] text-muted">KHI</span>
              </div>
              <dl className="divide-y divide-line">
                {[
                  ["Kitchens listed", String(businesses.length).padStart(2, "0")],
                  ["Meals sponsored", String(funded)],
                  ["Rescue pickups open", String(rescueListings().filter((r) => r.status === "open").length).padStart(2, "0")],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between px-5 py-4">
                    <dt className="text-[14px] text-ink-2">{k}</dt>
                    <dd className="num text-[28px] leading-none">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-ink px-5 py-4">
                <p className="text-[13px] text-muted">Live campaign</p>
                <p className="mt-1 text-[15px]">{liveCampaign.title}</p>
                <div className="mt-3 h-1.5 bg-paper-2">
                  <div className="h-full bg-saffron" style={{ width: `${pct}%` }} />
                </div>
                <p className="num mt-2 text-[12px] text-muted">
                  {funded} / {liveCampaign.targetMeals} meals · {pct}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOUR PILLARS */}
      <section className="mx-auto max-w-[1240px] px-5 md:px-8">
        <div className="grid border-b border-line md:grid-cols-4">
          {[
            ["01", "Discover", "Restaurants, bakeries, caterers and home chefs — with sources for every rating.", "/discover"],
            ["02", "Cater", "Describe your event. The agent finds kitchens that fit your budget, and shows its working.", "/catering"],
            ["03", "Sponsor", "Fund one meal or a hundred toward a community distribution, with proof of delivery.", "/campaigns"],
            ["04", "Rescue", "Kitchens list safe surplus food. Nearby NGOs request and collect it.", "/rescue"],
          ].map(([n, t, d, h]) => (
            <Link
              key={n}
              href={h}
              className="group border-line py-10 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0"
            >
              <p className="num text-[12px] text-muted">{n}</p>
              <h3 className="display mt-4 text-4xl group-hover:text-chili transition-colors">{t}</h3>
              <p className="mt-3 max-w-[260px] text-[14px] leading-relaxed text-ink-2">{d}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* AGENT PREVIEW */}
      <section className="mx-auto mt-24 grid max-w-[1240px] gap-12 px-5 md:grid-cols-12 md:px-8">
        <div className="md:col-span-5">
          <p className="eyebrow">AI catering agent</p>
          <h2 className="display mt-4 text-5xl md:text-6xl">
            150 meals. Rs 150,000.
            <br />
            <em>Who can actually do it?</em>
          </h2>
          <p className="mt-6 max-w-md text-[16px] leading-relaxed text-ink-2">
            Write your requirement the way you&apos;d say it. Gemini turns it into a brief; FOODGRID&apos;s
            own data does the ranking. No invented prices, no invented availability — anything
            unconfirmed is labelled.
          </p>
          <Link href="/catering" className="link-u mt-6 inline-block text-[15px] font-medium">
            Try the agent →
          </Link>
        </div>
        <div className="md:col-span-7">
          <div className="border border-line bg-card">
            <div className="border-b border-line px-5 py-4 text-[15px] italic text-ink-2">
              “I need 150 meals on January 10 in Gulshan-e-Iqbal, budget Rs 150,000, good biryani.”
            </div>
            <div className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
              {[
                ["Meals", "150"],
                ["Budget", "Rs 150,000"],
                ["Per meal", "Rs 1,000"],
                ["Date", "10 Jan"],
              ].map(([k, v]) => (
                <div key={k} className="bg-card px-5 py-4">
                  <p className="eyebrow">{k}</p>
                  <p className="num mt-1 text-[18px]">{v}</p>
                </div>
              ))}
            </div>
            <div className="px-5 py-4 text-[13px] text-muted">
              → ranked on budget fit, evidence of quality, capacity, distance and menu match.
            </div>
          </div>
        </div>
      </section>

      {/* KITCHENS */}
      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="flex items-end justify-between border-b border-ink pb-4">
          <h2 className="display text-5xl">On the grid</h2>
          <Link href="/discover" className="link-u text-[14px]">
            All kitchens →
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {featured.map((b, i) => (
            <li key={b.slug}>
              <Link
                href={`/business/${b.slug}`}
                className="group grid grid-cols-[40px_1fr_auto] items-baseline gap-4 py-5 md:grid-cols-[60px_1.2fr_1fr_160px_100px]"
              >
                <span className="num text-[12px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="display text-3xl group-hover:text-chili transition-colors">{b.name}</span>
                <span className="hidden text-[14px] text-ink-2 md:block">{b.specialty}</span>
                <span className="hidden text-[13px] text-muted md:block">
                  {typeLabel[b.type]} · {b.area}
                </span>
                <span className="num text-right text-[14px]">
                  {b.google ? `★ ${b.google.rating.toFixed(1)}` : "—"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* GIVE + RESCUE */}
      <section className="mx-auto mt-28 grid max-w-[1240px] gap-6 px-5 md:grid-cols-2 md:px-8">
        <Link href="/campaigns" className="group block bg-saffron/90 p-8 md:p-10">
          <p className="eyebrow !text-ink/70">Sponsor a meal</p>
          <p className="display mt-6 text-5xl">Fund one meal, or a hundred.</p>
          <p className="mt-4 max-w-sm text-[15px] text-ink-2">
            Back a community campaign meal by meal. Organisers post preparation and distribution
            proof — clearly labelled by who verified it.
          </p>
          <span className="mt-8 inline-block text-[15px] font-medium group-hover:underline">See campaigns →</span>
        </Link>
        <Link href="/rescue" className="group block bg-leaf p-8 text-paper md:p-10">
          <p className="eyebrow !text-paper/60">Food rescue</p>
          <p className="display mt-6 text-5xl">Good food shouldn&apos;t end in a bin.</p>
          <p className="mt-4 max-w-sm text-[15px] text-paper/80">
            Kitchens post safe surplus with a pickup deadline. Registered NGOs request it and
            confirm collection. Free for businesses, always.
          </p>
          <span className="mt-8 inline-block text-[15px] font-medium group-hover:underline">Open pickups →</span>
        </Link>
      </section>

      {/* BUSINESS */}
      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid gap-10 border-y border-ink py-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="eyebrow">For kitchens</p>
            <h2 className="display mt-4 text-5xl">Get found. Get catering leads.</h2>
          </div>
          <div className="md:col-span-7 md:pl-10">
            <ul className="space-y-3 text-[15px] text-ink-2">
              <li>— Claim your listing and add menus, prices and service area.</li>
              <li>— Run two promotions a month free. Upgrade for featured placement and analytics.</li>
              <li>— Receive catering requests and send quotations directly.</li>
            </ul>
            <Link
              href="/for-business"
              className="mt-8 inline-flex rounded-full bg-ink px-5 py-3 text-[15px] text-paper hover:bg-chili transition-colors"
            >
              See plans
            </Link>
            <p className="mt-4 text-[12px] text-muted">
              Paid placement is always labelled “Sponsored” and never changes quality rankings.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
