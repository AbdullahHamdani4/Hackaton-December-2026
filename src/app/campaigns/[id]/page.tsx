import Link from "next/link";
import { notFound } from "next/navigation";
import { contributionsFor, getCampaign } from "@/lib/store";
import { Container, Tag } from "@/components/ui";
import { SponsorForm } from "@/components/forms";
import { sponsorAction } from "@/app/actions";
import { bankDetails } from "@/lib/plans";

export const dynamic = "force-dynamic";

const evidenceLabel = {
  organizer: "Organiser submitted",
  platform_reviewed: "Platform reviewed",
  independent: "Independently verified",
} as const;

export default async function CampaignPage({ params, searchParams }: PageProps<"/campaigns/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const c = await getCampaign(id);
  if (!c) notFound();
  const pct = Math.round((c.fundedMeals / c.targetMeals) * 100);
  const remaining = c.targetMeals - c.fundedMeals - c.pledgedMeals;
  const open = (c.status === "funding" || c.status === "published") && remaining > 0;
  const backers = await contributionsFor(c.id);

  return (
    <Container className="pt-12">
      <Link href="/campaigns" className="link-u text-[13px] text-muted">
        ← All campaigns
      </Link>
      {sp.created && (
        <p className="mt-6 border-l-2 border-saffron pl-4 text-[14px]">
          Campaign submitted. It&apos;s awaiting review and will open for sponsorship once approved in the admin centre.
        </p>
      )}
      <div className="mt-8 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <div className="flex flex-wrap gap-2">
            
            <span className="eyebrow">
              {c.location} · {new Date(c.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </span>
          </div>
          <h1 className="font-semibold tracking-[-0.03em] mt-5 text-3xl md:text-7xl">{c.title}</h1>
          <p className="mt-6 text-[17px] leading-relaxed text-ink-2">{c.purpose}</p>

          <dl className="mt-10 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
            {[
              ["Menu", c.menu || "—"],
              ["Per meal", `Rs ${c.mealPrice}`],
              ["Target", `${c.targetMeals} meals`],
              ["Organiser", c.organizer],
            ].map(([k, v]) => (
              <div key={k} className="bg-card p-4">
                <dt className="eyebrow">{k}</dt>
                <dd className="mt-1 text-[15px]">{v}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-12">
            <h2 className="eyebrow">Evidence</h2>
            {c.evidence.length ? (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {c.evidence.map((e) => (
                  <li key={e.label} className="flex items-center justify-between py-3 text-[15px]">
                    {e.label}
                    <Tag tone={e.level === "independent" ? "leaf" : "line"}>{evidenceLabel[e.level]}</Tag>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-[14px] text-muted">
                No evidence yet. Organisers upload preparation and distribution proof as the campaign progresses. Recipient
                faces are never published without consent.
              </p>
            )}
          </section>
        </div>

        <aside className="md:col-span-5">
          <div className="card p-6 shadow-lift rounded-[22px]">
            <p className="num text-[44px] leading-none">{c.fundedMeals}</p>
            <p className="mt-1 text-[14px] text-muted">of {c.targetMeals} meals funded{c.pledgedMeals > 0 && ` · ${c.pledgedMeals} pledged, confirming`}</p>
            <div className="mt-4 h-2 bg-paper-2">
              <div className="h-full bg-saffron" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-8">
              {open ? (
                <SponsorForm action={sponsorAction} campaignId={c.id} mealPrice={c.mealPrice} remaining={remaining} bank={bankDetails} />
              ) : (
                <p className="text-[15px] text-ink-2">
                  {c.status === "pending_verification" ? "Awaiting review — sponsorship opens after approval." : "This campaign is no longer taking contributions."}
                </p>
              )}
            </div>
          </div>
          {backers.length > 0 && (
            <ul className="mt-6 divide-y divide-line text-[14px]">
              {backers.slice(0, 8).map((b) => (
                <li key={b.id} className="flex justify-between py-2.5">
                  <span>{b.name}</span>
                  <span className="num text-muted">{b.meals} meals{b.status === "pledged" ? " · confirming" : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </Container>
  );
}
