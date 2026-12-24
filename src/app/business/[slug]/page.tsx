import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Phone, AtSign } from "lucide-react";
import { businesses, getBusiness, typeLabel } from "@/lib/businesses";
import { Container, Tag } from "@/components/ui";
import { currentAccount } from "@/lib/auth";
import { profiles } from "@/lib/profiles";
import { ContactBusiness } from "@/components/contact-business";

export const dynamic = "force-dynamic";

export default async function BusinessPage({ params }: PageProps<"/business/[slug]">) {
  const { slug } = await params;
  const b = getBusiness(slug);
  if (!b) notFound();
  const [account, all] = await Promise.all([currentAccount(), profiles()]);
  const owner = all.find((p) => p.claimSlug === b.slug && p.verify === "verified") ?? null;
  const isOwner = !!account && owner?.id === account.uid;

  return (
    <>
      <section className="border-b border-line">
        <Container className="pb-12 pt-12 md:pt-16">
          <Link href="/discover" className="link-u text-[13px] text-muted">
            ← All kitchens
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="eyebrow">
              {typeLabel[b.type]} · {b.area}
            </span>
            {owner ? <Tag tone="leaf">Verified owner on FOODGRID</Tag> : <Tag>Unclaimed · from public sources</Tag>}
            {b.catering && <Tag tone="leaf">Takes bulk / catering orders</Tag>}
          </div>
          <h1 className="font-semibold tracking-[-0.03em] mt-5 text-4xl md:text-8xl">{b.name}</h1>
          <p className="mt-4 text-[18px] text-ink-2">{b.specialty}</p>
        </Container>
      </section>

      <Container className="mt-12 grid gap-12 md:grid-cols-12">
        <div className="space-y-12 md:col-span-7">
          <section>
            <h2 className="eyebrow">Known for</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {b.dishes.map((d, i) => (
                <li key={d} className="flex items-baseline gap-5 py-3.5">
                  <span className="num text-[12px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[17px]">{d}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="eyebrow">Prices</h2>
            {b.prices ? (
              <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{b.prices}</p>
            ) : (
              <p className="mt-4 text-[15px] text-muted">Not publicly listed. Ask the kitchen for a quote.</p>
            )}
            <p className="mt-2 text-[12px] text-muted">Publicly listed prices — may have changed. Not a FOODGRID quotation.</p>
          </section>

          {b.capacity && (
            <section>
              <h2 className="eyebrow">Orders & capacity</h2>
              <p className="mt-4 text-[15px] text-ink-2">{b.capacity}</p>
            </section>
          )}
        </div>

        <aside className="md:col-span-5">
          <div className="card">
            <div className="border-b border-ink px-6 py-4">
              <p className="eyebrow !text-ink">Reputation</p>
            </div>
            <div className="divide-y divide-line">
              <div className="px-6 py-5">
                <p className="text-[13px] text-muted">FOODGRID verified-order reviews</p>
                <p className="mt-1 text-[15px]">None yet — reviews open after a completed order.</p>
              </div>
              <div className="px-6 py-5">
                <p className="text-[13px] text-muted">Google</p>
                {b.google ? (
                  <p className="num mt-1 text-[26px]">
                    ★ {b.google.rating.toFixed(1)}{" "}
                    <span className="text-[14px] text-muted">from {b.google.reviews.toLocaleString()} reviews</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[15px] text-muted">No Google listing found</p>
                )}
              </div>
            </div>
            <p className="border-t border-line px-6 py-3 text-[11px] text-muted">
              Ratings from different sources are shown separately and never combined.
            </p>
          </div>

          <div className="mt-6 space-y-3 text-[14px]">
            {b.phone && (
              <a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-3 hover:text-chili">
                <Phone className="size-4" /> {b.phone}
              </a>
            )}
            {b.instagram && (
              <a href={b.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-chili">
                <AtSign className="size-4" /> Instagram
              </a>
            )}
            {b.sourceUrl && (
              <a href={b.sourceUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-muted hover:text-chili">
                <ExternalLink className="size-4" /> Source of this listing
              </a>
            )}
            {b.address && <p className="pt-2 text-muted">{b.address}</p>}
          </div>

          <div className="mt-8 rounded-[20px] bg-surface p-5 shadow-card">
            {isOwner ? (
              <>
                <p className="text-[15px] font-semibold">This is your kitchen</p>
                <Link href="/dashboard" className="mt-3 block rounded-full bg-ink py-3 text-center text-[14px] font-medium text-white hover:bg-chili">Open your dashboard</Link>
              </>
            ) : (
              <>
                <p className="text-[15px] font-semibold">Message {b.name}</p>
                <p className="mb-4 mt-1 text-[13px] text-muted">Ask them to feed people for you, or for payment details for a campaign.</p>
                <ContactBusiness slug={b.slug} name={b.name} signedIn={!!account} />
                <Link href={`/campaigns/request?business=${b.slug}`} className="mt-3 block text-center text-[13px] text-ink-2 underline-offset-4 hover:underline">
                  Ask them to feed people on your behalf →
                </Link>
              </>
            )}
          </div>
          {!owner && (
            <Link href={`/onboarding?edit=1&next=/dashboard`} className="mt-3 block rounded-full border border-line px-5 py-3 text-center text-[14px] hover:border-ink">
              Own {b.name}? Claim this listing
            </Link>
          )}        </aside>
      </Container>
    </>
  );
}
