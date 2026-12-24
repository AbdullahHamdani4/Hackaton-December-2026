import Link from "next/link";
import { KeyRound, Plus } from "lucide-react";
import { listingsForBusiness, pickupsForBusiness, pickupsForNgo, pkDateTime, timeLeft } from "@/lib/leftovers";
import { Tag } from "@/components/ui";

const tone = { pending: "saffron", accepted: "leaf", collected: "ink", declined: "line", cancelled: "line", expired: "line" } as const;
const card = "rounded-[20px] bg-surface p-6 shadow-card";

/** Owner's open listings and requests needing action. `slug` = claimSlug or owner uid. */
export async function BusinessRescuePanel({ slug }: { slug: string }) {
  const [ls, ps] = await Promise.all([listingsForBusiness(slug), pickupsForBusiness(slug)]);
  const open = ls.filter((l) => l.status === "open");
  const todo = ps.filter((p) => p.status === "pending" || p.status === "accepted");
  const rescued = ps.filter((p) => p.status === "collected").reduce((s, p) => s + p.servings, 0);
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold">Food rescue</h2>
          <p className="text-[13px] text-muted"><span className="num">{rescued}</span> servings rescued so far</p>
        </div>
        <Link href="/rescue/new" className="inline-flex items-center gap-1 rounded-full bg-chili px-4 py-2 text-[14px] text-white hover:bg-chili-ink">
          <Plus className="size-4" /> Post leftovers
        </Link>
      </div>
      <h3 className="mt-5 text-[14px] font-semibold">Needs your action ({todo.length})</h3>
      {todo.length === 0 && <p className="mt-1 text-[14px] text-muted">Nothing waiting.</p>}
      <ul className="mt-2 divide-y divide-line">
        {todo.map((p) => (
          <li key={p.id}>
            <Link href={`/rescue/${p.listingId}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:text-chili">
              <span>{p.ngoName} wants {p.amount} · ETA {p.eta}</span>
              <Tag tone={tone[p.status]}>{p.status === "pending" ? "Accept or decline" : "Enter pickup code"}</Tag>
            </Link>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-[14px] font-semibold">Open listings ({open.length})</h3>
      {open.length === 0 && <p className="mt-1 text-[14px] text-muted">No open listings.</p>}
      <ul className="mt-2 divide-y divide-line">
        {open.map((l) => (
          <li key={l.id}>
            <Link href={`/rescue/${l.id}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:text-chili">
              <span>{l.items.map((i) => `${i.name} ~${i.qty} ${i.unit}`).join(", ")}</span>
              <Tag tone="chili">{timeLeft(l.collectBy)}</Tag>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** NGO's requests, pickup codes and history. */
export async function NgoRescuePanel({ uid }: { uid: string }) {
  const ps = await pickupsForNgo(uid);
  const active = ps.filter((p) => p.status === "pending" || p.status === "accepted");
  const past = ps.filter((p) => !active.includes(p));
  const rescued = ps.filter((p) => p.status === "collected").reduce((s, p) => s + p.servings, 0);
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold">Food pickups</h2>
          <p className="text-[13px] text-muted"><span className="num">{rescued}</span> servings collected so far</p>
        </div>
        <Link href="/rescue" className="rounded-full bg-ink px-4 py-2 text-[14px] text-white hover:bg-chili">Find leftovers</Link>
      </div>
      <h3 className="mt-5 text-[14px] font-semibold">Active ({active.length})</h3>
      {active.length === 0 && <p className="mt-1 text-[14px] text-muted">No active requests.</p>}
      <ul className="mt-2 space-y-2">
        {active.map((p) => (
          <li key={p.id}>
            <Link href={`/rescue/${p.listingId}`} className="flex items-center justify-between gap-3 rounded-[14px] bg-canvas p-3 text-[14px] hover:text-chili">
              <span>{p.businessName} · {p.amount} · ETA {p.eta}</span>
              {p.status === "accepted" && p.code ? (
                <span className="num inline-flex items-center gap-1 font-semibold text-leaf"><KeyRound className="size-4" /> {p.code}</span>
              ) : (
                <Tag tone="saffron">Waiting for business</Tag>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {past.length > 0 && (
        <>
          <h3 className="mt-5 text-[14px] font-semibold">History</h3>
          <ul className="mt-2 divide-y divide-line">
            {past.map((p) => (
              <li key={p.id}>
                <Link href={`/rescue/${p.listingId}`} className="flex items-center justify-between gap-3 py-2.5 text-[14px] hover:text-chili">
                  <span>{p.businessName} · <span className="text-muted">{pkDateTime(p.createdAt)}</span></span>
                  <Tag tone={tone[p.status]}>{p.status === "collected" ? `${p.servings} servings` : p.status}</Tag>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
