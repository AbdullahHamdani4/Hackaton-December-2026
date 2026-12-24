import Link from "next/link";
import { businesses } from "@/lib/businesses";
import { auditLog, campaigns, contributions, payments, quotes, rescueListings } from "@/lib/store";
import { persistent } from "@/lib/db";
import { profiles } from "@/lib/profiles";
import { verifyAccountAction } from "./account-actions";
import { AdminCampaignQueue } from "@/components/campaign-panels";
import { pendingForAdmin } from "@/lib/campaigns";
import { Container, Tag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { campaignStatusAction, decideContributionAction, decidePaymentAction, evidenceAction, quoteStatusAction, rescueStatusAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const tabs = [
  ["overview", "Overview"],
  ["accounts", "Verify accounts"],
  ["payments", "Subscriptions"],
  ["quotes", "Quote requests"],
  ["campaigns", "Campaigns"],
  ["businesses", "Businesses"],
  ["audit", "Audit log"],
] as const;

const btn = "rounded-full border border-ink px-3 py-1 text-[12px] hover:bg-ink hover:text-paper transition-colors";

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser("/admin");
  if (!user.isAdmin) {
    return (
      <Container className="py-24">
        <p className="eyebrow">403</p>
        <h1 className="font-semibold tracking-[-0.03em] mt-4 text-3xl">Admins only.</h1>
        <p className="mt-4 text-[15px] text-ink-2">You&apos;re signed in as {user.email}, which doesn&apos;t have admin access.</p>
      </Container>
    );
  }
  const sp = await searchParams;
  const tab = (typeof sp.tab === "string" ? sp.tab : "overview") as (typeof tabs)[number][0];
  const [pays, camps, rescue, contribs, qs, audit, people] = await Promise.all([payments(), campaigns(), rescueListings(), contributions(), quotes(), auditLog(), profiles()]);
  const pendingAccounts = people.filter((p) => p.role !== "user" && p.verify === "pending");
  const queue = await pendingForAdmin();
  const pendingContribs = contribs.filter((c) => c.status === "pledged");
  const newQuotes = qs.filter((q) => q.status === "new");
  const approvedRevenue = pays.filter((p) => p.status === "approved").reduce((s, p) => s + p.amount, 0);
  const pendingPays = pays.filter((p) => p.status === "pending");
  const pendingCamps = camps.filter((c) => c.status === "pending_verification");
  const pendingRescue = rescue.filter((r) => r.status === "requested");

  return (
    <div className="min-h-[70vh] border-b border-line md:grid md:grid-cols-[220px_1fr]">
      <aside className="border-b border-line bg-card md:border-b-0 md:border-r">
        <div className="px-6 py-6">
          <p className="eyebrow">Control centre</p>
          <p className="mt-1 truncate text-[13px] text-muted">{user.email} · super admin</p>
          {!persistent() && <p className="mt-2 rounded-md bg-saffron-soft px-2 py-1 text-[11px] text-[#6b4a0e]">Storage: temporary memory. Add FIREBASE_SERVICE_ACCOUNT to save data.</p>}
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-4 md:flex-col">
          {tabs.map(([k, l]) => {
            const count = k === "accounts" ? pendingAccounts.length : k === "payments" ? pendingPays.length : k === "quotes" ? newQuotes.length : k === "campaigns" ? queue.campaigns.length + queue.pledges.length : 0;
            return (
              <Link
                key={k}
                href={`/admin?tab=${k}`}
                className={`flex items-center justify-between whitespace-nowrap rounded-md px-3 py-2 text-[14px] ${tab === k ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
              >
                {l}
                {count > 0 && <span className="num ml-3 rounded-full bg-chili px-1.5 text-[11px] text-paper">{count}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      <Container className="py-10 !mx-0 !max-w-none md:!px-10">
        {tab === "overview" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Overview</h1>
            <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
              {[
                ["Kitchens listed", businesses.length, "all unclaimed"],
                ["Subscription revenue", `Rs ${approvedRevenue.toLocaleString()}`, "approved payments only"],
                ["Pending payments", pendingPays.length, "awaiting verification"],
                ["Meals funded", camps.reduce((s, c) => s + c.fundedMeals, 0), `${pendingContribs.length} pledges awaiting confirmation`],
                ["Live campaigns", camps.filter((c) => c.status === "funding").length, `${pendingCamps.length} awaiting review`],
                ["Rescue listings open", rescue.filter((r) => r.status === "open").length, `${pendingRescue.length} pickup requests`],
                ["Quote requests", qs.length, `${newQuotes.length} new`],
                ["Pending admin actions", pendingPays.length + pendingContribs.length + newQuotes.length + pendingCamps.length + pendingRescue.length, "across queues"],
              ].map(([k, v, s]) => (
                <div key={String(k)} className="bg-card p-5">
                  <p className="eyebrow">{k}</p>
                  <p className="num mt-2 text-[30px] leading-none">{v}</p>
                  <p className="mt-2 text-[12px] text-muted">{s}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12px] text-muted">
              Platform revenue (subscriptions) and community contributions are tracked in separate ledgers and never combined.
            </p>
          </>
        )}

        {tab === "accounts" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Verify businesses & NGOs</h1>
            <p className="mt-2 text-[14px] text-muted">Check the proof document, call the number if unsure. Only verified accounts can post leftovers, request food or launch campaigns.</p>
            {people.filter((p) => p.role !== "user").length === 0 ? (
              <p className="mt-10 text-[15px] text-muted">No business or NGO signups yet.</p>
            ) : (
              <ul className="mt-8 space-y-4">
                {people
                  .filter((p) => p.role !== "user")
                  .sort((a, b) => (a.verify === "pending" ? -1 : 0) - (b.verify === "pending" ? -1 : 0))
                  .map((p) => (
                    <li key={p.id} className="grid gap-5 rounded-[20px] bg-surface p-5 shadow-card md:grid-cols-[160px_1fr_auto]">
                      {p.proof ? (
                        <a href={p.proof} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.proof} alt={`Proof from ${p.orgName}`} className="h-32 w-full rounded-xl object-cover" />
                        </a>
                      ) : (
                        <div className="grid h-32 place-items-center rounded-xl bg-canvas text-[12px] text-muted">No proof</div>
                      )}
                      <div className="text-[14px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag tone={p.role === "ngo" ? "leaf" : "saffron"}>{p.role === "ngo" ? "NGO" : (p.kind ?? "business").replace("_", " ")}</Tag>
                          <Tag tone={p.verify === "verified" ? "leaf" : p.verify === "rejected" ? "chili" : "line"}>{p.verify}</Tag>
                        </div>
                        <p className="mt-2 text-[17px] font-semibold">{p.orgName}</p>
                        <p className="text-ink-2">{p.name} · {p.phone} · {p.email}</p>
                        <p className="text-muted">{p.area}{p.address ? ` · ${p.address}` : ""}{p.regNumber ? ` · Reg/NTN ${p.regNumber}` : ""}</p>
                        {p.claimSlug && <p className="mt-1 text-chili-ink">Claims listing: {businesses.find((b) => b.slug === p.claimSlug)?.name ?? p.claimSlug}</p>}
                        {p.verifyNote && <p className="mt-1 text-muted">Note: {p.verifyNote}</p>}
                      </div>
                      {p.verify === "pending" && (
                        <form action={verifyAccountAction} className="flex flex-col gap-2">
                          <input type="hidden" name="id" value={p.id} />
                          <input name="note" placeholder="Note (optional)" className="border-b border-line-strong bg-transparent py-1 text-[13px] outline-none" />
                          <button name="decision" value="approve" className={btn}>Verify</button>
                          <button name="decision" value="reject" className={`${btn} !border-chili text-chili hover:!bg-chili`}>Reject</button>
                        </form>
                      )}
                    </li>
                  ))}
              </ul>
            )}
          </>
        )}

        {tab === "payments" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Subscription payments</h1>
            <p className="mt-2 text-[14px] text-muted">Bank-transfer submissions. Plans activate only on approval.</p>
            {pays.length === 0 ? (
              <p className="mt-10 text-[15px] text-muted">No submissions yet.</p>
            ) : (
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {pays.map((p) => (
                  <li key={p.id} className="grid gap-6 py-6 lg:grid-cols-[1fr_200px_auto]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag tone={p.status === "approved" ? "leaf" : p.status === "rejected" ? "chili" : "saffron"}>{p.status}</Tag>
                        <span className="num text-[12px] text-muted">{p.id}</span>
                      </div>
                      <p className="mt-2 text-[17px]">
                        {p.business} · {p.plan} · <span className="num">Rs {p.amount.toLocaleString()}</span>
                      </p>
                      <p className="num text-[13px] text-muted">Ref {p.reference} · {new Date(p.at).toLocaleString("en-GB")}</p>
                      {p.aiCheck && (
                        <div className="mt-3 border-l-2 border-line-strong pl-3 text-[13px]">
                          <p>
                            AI read: <b className={p.aiCheck.verdict === "consistent" ? "text-leaf" : "text-chili-ink"}>{p.aiCheck.verdict}</b> — {p.aiCheck.notes}
                          </p>
                          {p.aiCheck.extracted && (
                            <p className="num mt-1 text-muted">
                              {Object.entries(p.aiCheck.extracted)
                                .map(([k, v]) => `${k}: ${v ?? "—"}`)
                                .join(" · ")}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-muted">AI assists only — confirm against the bank statement.</p>
                        </div>
                      )}
                    </div>
                    {p.screenshotData && (
                      <a href={p.screenshotData} target="_blank" rel="noreferrer" className="block border border-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.screenshotData} alt={`Payment screenshot from ${p.business}`} className="h-36 w-full object-cover object-top" />
                      </a>
                    )}
                    {p.status === "pending" && (
                      <form action={decidePaymentAction} className="flex flex-col gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input name="reason" placeholder="Reason (optional)" className="border-b border-line-strong bg-transparent py-1 text-[13px] outline-none" />
                        <button name="decision" value="approve" className={btn}>
                          Approve
                        </button>
                        <button name="decision" value="reject" className={`${btn} !border-chili text-chili hover:!bg-chili`}>
                          Reject
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "quotes" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Catering quote requests</h1>
            <p className="mt-2 text-[14px] text-muted">Sent from the AI catering agent. Contact the kitchen, then the customer.</p>
            {qs.length === 0 ? (
              <p className="mt-10 text-[15px] text-muted">No quote requests yet.</p>
            ) : (
              <ul className="mt-8 divide-y divide-line border-y border-line">
                {qs.map((q) => (
                  <li key={q.id} className="grid gap-4 py-5 md:grid-cols-[1fr_auto]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag tone={q.status === "new" ? "saffron" : q.status === "contacted" ? "leaf" : "line"}>{q.status}</Tag>
                        <span className="text-[12px] text-muted">{new Date(q.at).toLocaleString("en-GB")}</span>
                      </div>
                      <p className="mt-2 text-[16px]">
                        <b>{q.name}</b> → {q.businessName}
                      </p>
                      <p className="num text-[13px] text-ink-2">
                        {q.phone} · {q.email} · {q.meals ?? "?"} meals · {q.date ?? "no date"} · {q.area ?? "no area"}
                        {q.estimate ? ` · est. Rs ${q.estimate.toLocaleString()}` : ""}
                      </p>
                      <p className="mt-2 text-[13px] text-muted">“{q.brief}”</p>
                    </div>
                    {q.status !== "closed" && (
                      <form action={quoteStatusAction} className="flex items-start gap-2">
                        <input type="hidden" name="id" value={q.id} />
                        {q.status === "new" && <button name="status" value="contacted" className={btn}>Mark contacted</button>}
                        <button name="status" value="closed" className={btn}>Close</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "campaigns" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Campaigns & payments to confirm</h1>
            <p className="mt-2 text-[14px] text-muted">Approve restaurant campaigns before they go public. Confirm each meal payment against the NayaPay statement.</p>
            <div className="mt-8"><AdminCampaignQueue /></div>
          </>
        )}

        {tab === "businesses" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Businesses</h1>
            <table className="mt-8 w-full text-left text-[14px]">
              <thead className="border-b border-ink">
                <tr className="eyebrow">
                  <th className="py-3 font-normal">Name</th>
                  <th className="font-normal">Type</th>
                  <th className="font-normal">Area</th>
                  <th className="font-normal">Status</th>
                  <th className="font-normal">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {businesses.map((b) => (
                  <tr key={b.slug}>
                    <td className="py-3"><Link href={`/business/${b.slug}`} className="link-u">{b.name}</Link></td>
                    <td>{b.type.replace("_", " ")}</td>
                    <td>{b.area}</td>
                    <td><Tag>Unclaimed</Tag></td>
                    <td>{b.sourceUrl ? <a href={b.sourceUrl} target="_blank" rel="noreferrer" className="link-u text-muted">link</a> : <span className="text-chili-ink">missing</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === "audit" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Audit log</h1>
            {audit.length === 0 ? (
              <p className="mt-8 text-[15px] text-muted">No admin actions yet.</p>
            ) : (
              <ul className="num mt-8 divide-y divide-line border-y border-line text-[13px]">
                {audit.map((a) => (
                  <li key={a.id} className="grid gap-2 py-3 md:grid-cols-[180px_140px_160px_1fr]">
                    <span className="text-muted">{new Date(a.at).toLocaleString("en-GB")}</span>
                    <span>{a.actor}</span>
                    <span>{a.action}</span>
                    <span>{a.target}{a.reason && ` — ${a.reason}`}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
