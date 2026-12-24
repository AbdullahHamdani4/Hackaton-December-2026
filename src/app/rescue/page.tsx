import Link from "next/link";
import { Clock, MapPin, Package, Plus, ShieldCheck } from "lucide-react";
import { currentAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { listings, pkTime, stats, storageLabel, timeLeft } from "@/lib/leftovers";
import { Container, PageHead, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Rescue({ searchParams }: PageProps<"/rescue">) {
  const sp = await searchParams;
  const area = typeof sp.area === "string" ? sp.area : "";
  const [acc, open, st] = await Promise.all([currentAccount(), listings({ open: true }), stats()]);
  const p = acc?.profile ?? null;
  const areas = [...new Set(open.map((l) => l.area))].sort();
  const shown = area ? open.filter((l) => l.area === area) : open;

  let cta: React.ReactNode;
  if (!acc)
    cta = (
      <Link href="/login?next=/rescue" className="rounded-full bg-chili px-5 py-3 text-[15px] font-medium text-white hover:bg-chili-ink">
        Sign in to post or request
      </Link>
    );
  else if (p?.role === "business")
    cta = isVerified(p) ? (
      <Link href="/rescue/new" className="inline-flex items-center gap-2 rounded-full bg-chili px-5 py-3 text-[15px] font-medium text-white hover:bg-chili-ink">
        <Plus className="size-4" /> Post tonight&apos;s leftovers
      </Link>
    ) : (
      <p className="max-w-xs rounded-[16px] bg-saffron-soft p-4 text-[14px]">Your business is awaiting verification. You can post leftovers once it is verified.</p>
    );
  else if (p?.role === "ngo")
    cta = isVerified(p) ? (
      <p className="max-w-xs rounded-[16px] bg-leaf-soft p-4 text-[14px] text-leaf">Verified NGO. Open a listing below and press Request.</p>
    ) : (
      <p className="max-w-xs rounded-[16px] bg-saffron-soft p-4 text-[14px]">Your NGO is awaiting verification. You can request food once it is verified.</p>
    );
  else
    cta = (
      <p className="max-w-xs text-[14px] text-ink-2">
        Only verified NGOs collect food. Run an NGO? <Link href="/onboarding" className="text-chili underline">Register it</Link>.
      </p>
    );

  return (
    <>
      <PageHead eyebrow="Food rescue" title={<>Tonight&apos;s leftovers, <em>not the bin.</em></>} aside={cta}>
        Bakeries, restaurants and home chefs post what they usually have left at night. Verified NGOs request it, the
        business accepts, and pickup is confirmed with a code.
      </PageHead>
      <Container>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Servings rescued", st.servingsRescued],
            ["Pickups completed", st.pickupsDone],
            ["Open listings", st.activeListings],
            ["NGOs helped", st.ngosHelped],
          ].map(([k, v]) => (
            <div key={k} className="rounded-[20px] bg-surface p-5 shadow-card">
              <p className="num text-[28px] font-semibold">{v}</p>
              <p className="text-[13px] text-muted">{k}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex gap-1.5 overflow-x-auto">
          {["", ...areas].map((a) => (
            <Link
              key={a || "all"}
              href={a ? `/rescue?area=${encodeURIComponent(a)}` : "/rescue"}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-[14px] ${area === a ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-soft hover:text-ink"}`}
            >
              {a || "All areas"}
            </Link>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="mt-6 rounded-[20px] bg-surface p-10 text-center shadow-card">
            <Package className="mx-auto size-6 text-muted" />
            <p className="mt-3 text-[18px] font-semibold">No leftovers open right now{area ? ` in ${area}` : ""}.</p>
            <p className="mt-1 text-[14px] text-muted">Most listings appear in the evening. Check back after 8 pm.</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((l) => (
              <li key={l.id}>
                <Link href={`/rescue/${l.id}`} className="block h-full rounded-[20px] bg-surface p-5 shadow-card transition-transform hover:-translate-y-0.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[17px] font-semibold">{l.businessName}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted">
                        <MapPin className="size-3.5" /> {l.area}
                      </p>
                    </div>
                    <Tag tone="chili">
                      <Clock className="size-3" /> {timeLeft(l.collectBy)}
                    </Tag>
                  </div>
                  <ul className="mt-4 space-y-1 text-[14px]">
                    {l.items.map((i, n) => (
                      <li key={n} className="flex justify-between gap-2">
                        <span>{i.name}</span>
                        <span className="num text-ink-2">~{i.qty} {i.unit}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Tag>{pkTime(l.readyFrom)} to {pkTime(l.collectBy)}</Tag>
                    <Tag>{storageLabel[l.storage]}</Tag>
                    {l.repeatDaily && <Tag tone="leaf">Daily</Tag>}
                    <Tag tone="line"><ShieldCheck className="size-3" /> Verified business</Tag>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
