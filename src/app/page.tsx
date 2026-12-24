import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock3, Sparkles } from "lucide-react";
import { businesses, typeLabel } from "@/lib/businesses";
import { campaigns } from "@/lib/campaigns";
import { stats as rescueStats } from "@/lib/leftovers";
import { photos } from "@/lib/photos";
import { Monogram } from "@/components/monogram";
import { Progress } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [camps, rs] = await Promise.all([campaigns({}), rescueStats()]);
  const live = camps.find((c) => c.status === "funding") ?? null;
  const pct = live ? Math.round((live.confirmedMeals / live.targetMeals) * 100) : 0;
  const openRescue = rs.activeListings;
  const rated = businesses.filter((b) => b.google).slice(0, 3);

  return (
    <>
      {/* HERO */}
      <section className="mx-auto max-w-[1240px] px-5 pt-10 md:px-8 md:pt-14">
        <div className="grid items-stretch gap-6 lg:grid-cols-[1.05fr_1fr]">
          <div className="flex flex-col justify-between rounded-[28px] bg-surface p-8 shadow-card md:p-12">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-canvas px-3 py-1.5 text-[12.5px] text-ink-2">
                <span className="size-1.5 rounded-full bg-leaf" /> Live in Karachi
              </span>
              <h1 className="display mt-8 text-[56px] md:text-[84px]">
                Karachi&apos;s kitchens,
                <br />
                <em className="text-chili">on one grid.</em>
              </h1>
              <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-2">
                Order from restaurants, bakeries and home chefs. Send tonight's leftovers to verified NGOs instead of the bin. Fund meals that a restaurant cooks and serves.
              </p>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link href="/discover" className="group inline-flex items-center gap-2 rounded-full bg-chili px-6 py-3.5 text-[15px] font-medium text-white hover:bg-chili-ink transition-colors">
                <Sparkles className="size-4" /> Browse kitchens
              </Link>
              <Link href="/rescue" className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[15px] font-medium text-ink hover:bg-canvas transition-colors">
                See tonight's leftovers <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>

          <div className="relative min-h-[420px] overflow-hidden rounded-[28px] bg-ink">
            <Image src={photos.hero.src} alt={photos.hero.alt} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover opacity-90" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
            {/* floating agent card */}
            <div className="absolute inset-x-5 bottom-5 rounded-2xl bg-surface p-5 shadow-lift md:inset-x-auto md:right-6 md:bottom-6 md:w-[340px]">
              <p className="flex items-center gap-2 text-[12px] font-medium text-chili">
                <Sparkles className="size-3.5" /> Catering agent
              </p>
              <p className="mt-2 text-[14px] leading-snug text-ink-2">“150 meals, Jan 10, Rs 150,000, biryani, Gulshan”</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ["150", "meals"],
                  ["Rs 1,000", "per meal"],
                  ["3", "matches"],
                ].map(([v, k]) => (
                  <div key={k} className="rounded-xl bg-canvas px-2 py-2.5">
                    <p className="num text-[15px] font-medium">{v}</p>
                    <p className="text-[11px] text-muted">{k}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* stat strip */}
        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line md:grid-cols-4">
          {[
            [String(businesses.length), "kitchens listed"],
            [String(rs.servingsRescued), "servings rescued"],
            [String(openRescue), "leftover listings open"],
            ["Rs 0", "to list your kitchen"],
          ].map(([v, k]) => (
            <div key={k} className="bg-surface px-6 py-5">
              <dd className="num text-[28px] font-medium leading-none">{v}</dd>
              <dt className="mt-2 text-[13px] text-muted">{k}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* WHAT YOU CAN DO — bento */}
      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-chili">One platform, four jobs</p>
          <h2 className="mt-3 text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] md:text-[44px]">
            From a family dawat to a hundred meals for strangers.
          </h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-6">
          <Link href="/catering" className="group relative col-span-6 overflow-hidden rounded-[24px] bg-ink text-white md:col-span-4 md:row-span-2 lift">
            <Image src={photos.catering.src} alt={photos.catering.alt} fill sizes="(min-width:768px) 66vw, 100vw" className="object-cover opacity-45 transition-transform duration-700 group-hover:scale-[1.03]" />
            <div className="relative flex h-full min-h-[380px] flex-col justify-end p-8 md:p-10">
              <p className="text-[13px] font-medium text-saffron">AI catering agent</p>
              <h3 className="mt-3 max-w-md text-[32px] font-semibold leading-[1.1] tracking-[-0.02em]">Describe the event. Get three kitchens that can actually do it.</h3>
              <p className="mt-3 max-w-md text-[15px] text-white/75">Budget fit, menu match, reviews and capacity — with everything it couldn&apos;t confirm clearly marked.</p>
              <span className="mt-6 inline-flex items-center gap-2 text-[15px] font-medium">
                Try it <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          <Link href="/discover" className="group col-span-6 flex flex-col rounded-[24px] bg-surface p-7 shadow-card sm:col-span-3 md:col-span-2 lift">
            <p className="text-[13px] font-medium text-muted">Discover</p>
            <h3 className="mt-2 text-[22px] font-semibold tracking-tight">Kitchens with receipts.</h3>
            <p className="mt-2 text-[14px] text-ink-2">Every rating shows its source. Paid placement is always labelled.</p>
            <div className="mt-auto flex -space-x-2 pt-6">
              {businesses.slice(0, 5).map((b) => (
                <Monogram key={b.slug} name={b.name} type={b.type} size="sm" ring />
              ))}
            </div>
          </Link>

          <Link href="/campaigns" className="group col-span-6 flex flex-col rounded-[24px] bg-saffron-soft p-7 sm:col-span-3 md:col-span-2 lift">
            <p className="text-[13px] font-medium text-[#7a5310]">Sponsor a meal</p>
            {live ? (
              <>
                <h3 className="mt-2 text-[22px] font-semibold tracking-tight">{live.title}</h3>
                <div className="mt-auto pt-6">
                  <Progress value={pct} />
                  <p className="num mt-2 text-[13px] text-ink-2">
                    {live.confirmedMeals} of {live.targetMeals} meals · {pct}%
                  </p>
                </div>
              </>
            ) : (
              <>
                <h3 className="mt-2 text-[22px] font-semibold tracking-tight">Fund meals for people who need them.</h3>
                <p className="mt-auto pt-6 text-[14px] font-medium">Start the first campaign →</p>
              </>
            )}
          </Link>

          <Link href="/rescue" className="group relative col-span-6 overflow-hidden rounded-[24px] bg-leaf text-white md:col-span-3 lift">
            <Image src={photos.rescue.src} alt={photos.rescue.alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover opacity-30" />
            <div className="relative flex min-h-[240px] flex-col justify-end p-7">
              <p className="flex items-center gap-2 text-[13px] font-medium text-white/80">
                <Clock3 className="size-4" /> {openRescue} pickups open now
              </p>
              <h3 className="mt-2 text-[24px] font-semibold tracking-tight">Food rescue for NGOs</h3>
              <p className="mt-1 text-[14px] text-white/75">Safe surplus, hard deadlines, free for every kitchen.</p>
            </div>
          </Link>

          <Link href="/for-business" className="group relative col-span-6 overflow-hidden rounded-[24px] bg-surface shadow-card md:col-span-3 lift">
            <div className="grid h-full sm:grid-cols-2">
              <div className="flex flex-col p-7">
                <p className="text-[13px] font-medium text-muted">For kitchens</p>
                <h3 className="mt-2 text-[24px] font-semibold tracking-tight">Get found. Get catering leads.</h3>
                <p className="mt-2 text-[14px] text-ink-2">List free. Two promotions a month, free.</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[14px] font-medium">
                  See plans <ArrowRight className="size-4" />
                </span>
              </div>
              <div className="relative hidden min-h-[220px] sm:block">
                <Image src={photos.bakery.src} alt={photos.bakery.alt} fill sizes="25vw" className="object-cover" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* TRUST */}
      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid gap-10 rounded-[28px] bg-surface p-8 shadow-card md:grid-cols-[1fr_1.2fr] md:p-12">
          <div>
            <p className="text-[13px] font-medium text-chili">Built on honesty</p>
            <h2 className="mt-3 text-[32px] font-semibold leading-[1.1] tracking-[-0.03em]">No invented prices. No blended ratings. No fake proof.</h2>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2">
            {[
              ["Sourced listings", "Every kitchen links to where its information came from, and stays “Unclaimed” until the owner joins."],
              ["Separate ratings", "FOODGRID verified-order reviews and Google ratings are shown side by side — never merged."],
              ["AI that admits gaps", "The catering agent labels capacity, availability and price as unconfirmed until a kitchen quotes."],
              ["Labelled evidence", "Campaign proof says who checked it: the organiser, FOODGRID, or an independent verifier."],
            ].map(([t, d]) => (
              <li key={t}>
                <BadgeCheck className="size-5 text-leaf" />
                <p className="mt-3 text-[15px] font-semibold">{t}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* KITCHENS RAIL */}
      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="flex items-end justify-between">
          <h2 className="text-[32px] font-semibold tracking-[-0.03em]">Well-reviewed right now</h2>
          <Link href="/discover" className="hidden items-center gap-1.5 text-[14px] font-medium sm:inline-flex">
            All kitchens <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {rated.map((b) => (
            <Link key={b.slug} href={`/business/${b.slug}`} className="group flex items-center gap-4 rounded-[20px] bg-surface p-5 shadow-card lift">
              <Monogram name={b.name} type={b.type} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-semibold">{b.name}</p>
                <p className="truncate text-[13px] text-muted">
                  {typeLabel[b.type]} · {b.area}
                </p>
              </div>
              <div className="text-right">
                <p className="num text-[16px] font-medium">★ {b.google!.rating.toFixed(1)}</p>
                <p className="num text-[11px] text-muted">{b.google!.reviews.toLocaleString()} on Google</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
