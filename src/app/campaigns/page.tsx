import Image from "next/image";
import Link from "next/link";
import { photos } from "@/lib/photos";
import { campaigns, statusLabel, type CampaignStatus } from "@/lib/campaigns";
import { currentAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { Container, PageHead, Progress, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

const filters: { key: string; label: string; status?: CampaignStatus }[] = [
  { key: "", label: "All" },
  { key: "funding", label: "Needs funding", status: "funding" },
  { key: "funded", label: "Fully funded", status: "funded" },
  { key: "distributed", label: "Served", status: "distributed" },
];

export default async function Campaigns({ searchParams }: PageProps<"/campaigns">) {
  const sp = await searchParams;
  const st = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const [list, me] = await Promise.all([campaigns({ status: filters.find((f) => f.key === st)?.status, q }), currentAccount()]);
  const canLaunch = me?.profile?.role === "business" && isVerified(me.profile);

  return (
    <>
      <PageHead
        eyebrow="Feed people"
        title={<>Fund a meal, <em>watch it served.</em></>}
        aside={
          <div className="flex flex-wrap gap-2">
            {canLaunch && (
              <Link href="/campaigns/new" className="rounded-full bg-chili px-5 py-2.5 text-[14px] font-medium text-white hover:bg-chili-ink">Launch a campaign</Link>
            )}
            <Link href="/campaigns/request" className="rounded-full border border-line-strong px-5 py-2.5 text-[14px] font-medium hover:border-ink">Ask a restaurant to feed people</Link>
          </div>
        }
      >
        Verified Karachi restaurants and home chefs cook for people in need. You fund any number of meals — even half a meal — and get the
        video when they are served.
      </PageHead>

      <Container>
        <form className="flex flex-wrap items-center gap-2">
          {filters.map((f) => (
            <Link key={f.key} href={f.key ? `/campaigns?status=${f.key}` : "/campaigns"} className={`rounded-full px-4 py-1.5 text-[13px] ${st === f.key ? "bg-ink text-white" : "bg-canvas-2 text-ink-2 hover:bg-line"}`}>
              {f.label}
            </Link>
          ))}
          {st && <input type="hidden" name="status" value={st} />}
          <input name="q" defaultValue={q} placeholder="Search area, dish, restaurant" className="ml-auto w-full rounded-full border border-line-strong bg-surface px-4 py-2 text-[13.5px] outline-none focus:border-ink sm:w-72" />
        </form>

        {list.length === 0 ? (
          <div className="mt-8 rounded-[22px] bg-surface p-10 text-center shadow-card">
            <p className="text-[18px] font-semibold">{q || st ? "No campaigns match." : "No live campaigns yet."}</p>
            <p className="mt-2 text-[14px] text-muted">
              Restaurants launch campaigns after FOODGRID verifies them. You can also{" "}
              <Link href="/campaigns/request" className="text-chili underline">ask a restaurant directly</Link>.
            </p>
          </div>
        ) : (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c, i) => {
              const pct = Math.round((c.confirmedMeals / c.targetMeals) * 100);
              const img = [photos.plates, photos.catering, photos.rescue, photos.hero][i % 4];
              return (
                <li key={c.id}>
                  <Link href={`/campaigns/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-surface shadow-card lift">
                    <div className="relative h-44 overflow-hidden bg-canvas-2">
                      {c.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.cover} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      ) : (
                        <Image src={img.src} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                      )}
                      <div className="absolute left-4 top-4">
                        <Tag tone={c.status === "distributed" ? "leaf" : c.status === "funding" ? "saffron" : "ink"}>{statusLabel[c.status]}</Tag>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <p className="text-[12.5px] text-muted">
                        {c.businessName} · {c.area} · {new Date(c.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </p>
                      <h2 className="mt-1.5 text-[19px] font-semibold leading-snug tracking-tight transition-colors group-hover:text-chili">{c.title}</h2>
                      <p className="mt-1.5 text-[13.5px] text-ink-2">
                        {c.menu} · <span className="num">Rs {c.mealPrice}</span> / meal
                      </p>
                      <div className="mt-auto pt-6">
                        <Progress value={pct} tone={c.status === "distributed" ? "leaf" : "saffron"} />
                        <div className="mt-2 flex justify-between text-[12.5px]">
                          <span className="num font-medium">{c.confirmedMeals}/{c.targetMeals} meals</span>
                          <span className="num text-muted">{c.pledgedMeals > 0 ? `+${c.pledgedMeals} pending` : `${pct}%`}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </>
  );
}
