import Link from "next/link";
import { Clock, MessageSquare, Pencil, ShieldCheck, ShieldAlert } from "lucide-react";
import { requireAccount } from "@/lib/auth";
import { getBusiness } from "@/lib/businesses";
import { ordersForUser, threadsForBusiness, threadsForUser } from "@/lib/chat";
import { Container, Tag } from "@/components/ui";
import { DashboardPanels } from "./panels";

export const dynamic = "force-dynamic";

const roleLabel = { user: "Personal account", business: "Food business", ngo: "NGO" } as const;

export default async function Dashboard() {
  const a = await requireAccount("/dashboard");
  const p = a.profile;
  const listing = p.claimSlug ? getBusiness(p.claimSlug) : null;
  const verified = p.role !== "user" && p.verify === "verified";
  const [mine, incoming, orders] = await Promise.all([
    threadsForUser(a.uid),
    verified && p.claimSlug ? threadsForBusiness(p.claimSlug) : Promise.resolve([]),
    ordersForUser(a.uid),
  ]);
  const threads = [...incoming, ...mine].sort((x, y) => (y.lastAt ?? "").localeCompare(x.lastAt ?? "")).slice(0, 6);

  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-chili">{roleLabel[p.role]}</p>
          <h1 className="mt-2 text-[40px] font-semibold leading-tight tracking-[-0.03em]">{p.role === "user" ? `Hi, ${p.name.split(" ")[0]}` : p.orgName}</h1>
        </div>
        <Link href="/onboarding?edit=1&next=/dashboard" className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-[14px] hover:border-ink">
          <Pencil className="size-4" /> Edit profile
        </Link>
      </div>

      {p.role !== "user" && (
        <div
          className={`mt-6 flex items-start gap-3 rounded-[20px] p-5 ${
            verified ? "bg-leaf-soft text-leaf" : p.verify === "rejected" ? "bg-chili-soft text-chili-ink" : "bg-saffron-soft text-[#6b4a0e]"
          }`}
        >
          {verified ? <ShieldCheck className="mt-0.5 size-5 shrink-0" /> : p.verify === "rejected" ? <ShieldAlert className="mt-0.5 size-5 shrink-0" /> : <Clock className="mt-0.5 size-5 shrink-0" />}
          <div className="text-[14px]">
            <p className="font-semibold">
              {verified ? "Verified by FOODGRID" : p.verify === "rejected" ? "Verification was not approved" : "Awaiting verification"}
            </p>
            <p className="mt-0.5">
              {verified
                ? p.role === "ngo"
                  ? "You can request leftover food from kitchens near you."
                  : "You can post leftovers, launch campaigns and receive orders."
                : p.verify === "rejected"
                  ? `${p.verifyNote ?? "Please check your details and proof."} Update your profile to apply again.`
                  : "We're checking your proof document. You'll be able to act as soon as you're verified."}
            </p>
            {listing && <p className="mt-1">Listing: <Link href={`/business/${listing.slug}`} className="underline">{listing.name}</Link></p>}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <DashboardPanels role={p.role} verified={verified} uid={a.uid} slug={p.claimSlug ?? null} />

          {orders.length > 0 && (
            <section className="rounded-[20px] bg-surface p-6 shadow-card">
              <h2 className="text-[18px] font-semibold tracking-tight">Your food orders</h2>
              <ul className="mt-4 divide-y divide-line">
                {orders.map((o) => (
                  <li key={o.offer.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]">
                    <div>
                      <Link href={`/chat/${o.threadId}`} className="font-medium hover:text-chili">{o.businessName}</Link>
                      <p className="text-[12.5px] text-muted">{o.offer.items} · {o.offer.people} people · {o.offer.date}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="num">Rs {o.offer.price.toLocaleString()}</span>
                      <Tag tone={o.offer.status === "completed" ? "leaf" : "saffron"}>{o.offer.status}</Tag>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-[20px] bg-surface p-6 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-semibold tracking-tight">Messages</h2>
              <Link href="/chat" className="text-[13px] text-ink-2 hover:text-chili">All →</Link>
            </div>
            {threads.length === 0 ? (
              <p className="mt-3 text-[14px] text-muted">
                No conversations yet. {p.role === "user" && <>Open any kitchen on <Link href="/discover" className="underline">Discover</Link> to message it.</>}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {threads.map((t) => {
                  const asBusiness = t.businessSlug === p.claimSlug && t.userId !== a.uid;
                  const unread = asBusiness ? t.unreadForBusiness : t.unreadForUser;
                  return (
                    <li key={t.id}>
                      <Link href={`/chat/${t.id}`} className="flex items-start gap-3 py-3">
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-muted" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-[14px] font-medium">
                            {asBusiness ? t.userName : t.businessName}
                            {unread && <span className="size-2 rounded-full bg-chili" />}
                          </span>
                          <span className="block truncate text-[12.5px] text-muted">{t.lastMessage}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-[20px] bg-surface p-6 text-[14px] shadow-card">
            <h2 className="text-[18px] font-semibold tracking-tight">Account</h2>
            <dl className="mt-3 space-y-1.5 text-ink-2">
              <div>{p.name}</div>
              <div>{p.phone}</div>
              <div className="text-muted">{a.email}</div>
              {p.area && <div className="text-muted">{p.area}</div>}
            </dl>
          </section>
        </aside>
      </div>
    </Container>
  );
}
