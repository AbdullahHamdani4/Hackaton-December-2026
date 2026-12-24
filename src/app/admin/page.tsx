import Link from "next/link";
import { businesses } from "@/lib/businesses";
import { auditLog, campaigns, contributions, payments, quotes, rescueListings } from "@/lib/store";
import { persistent } from "@/lib/db";
import { Container, Tag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { campaignStatusAction, decideContributionAction, decidePaymentAction, evidenceAction, quoteStatusAction, rescueStatusAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const tabs = [
  ["overview", "Overview"],
  ["payments", "Subscriptions"],
  ["sponsorships", "Sponsorships"],
  ["quotes", "Quote requests"],
  ["campaigns", "Campaigns"],
  ["rescue", "Food rescue"],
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
  const [pays, camps, rescue, contribs, qs, audit] = await Promise.all([payments(), campaigns(), rescueListings(), contributions(), quotes(), auditLog()]);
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
            const count = k === "payments" ? pendingPays.length : k === "sponsorships" ? pendingContribs.length : k === "quotes" ? newQuotes.length : k === "campaigns" ? pendingCamps.length : k === "rescue" ? pendingRescue.length : 0;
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

        {tab === "sponsorships" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Meal sponsorships</h1>
            <p className="mt-2 text-[14px] text-muted">Confirm each pledge against the bank statement. Only confirmed meals count toward a campaign.</p>
            {contribs.length === 0 ? (
              <p className="mt-10 text-[15px] text-muted">No sponsorships yet.</p>
            ) : (
              <table className="mt-8 w-full text-left text-[14px]">
                <thead className="border-b border-ink">
                  <tr className="eyebrow">
                    <th className="py-3 font-normal">Sponsor</th>
                    <th className="font-normal">Campaign</th>
                    <th className="font-normal">Meals / amount</th>
                    <th className="font-normal">Bank ref</th>
                    <th className="text-right font-normal">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {contribs.map((c) => (
                    <tr key={c.id}>
                      <td className="py-4 pr-3">
                        {c.name}
                        <p className="text-[12px] text-muted">{c.email} · {new Date(c.at).toLocaleString("en-GB")}</p>
                      </td>
                      <td className="pr-3">{c.campaignTitle}</td>
                      <td className="num">{c.meals} · Rs {c.amount.toLocaleString()}</td>
                      <td className="num">{c.reference}</td>
                      <td className="text-right">
                        {c.status === "pledged" ? (
                          <form action={decideContributionAction} className="inline-flex gap-2">
                            <input type="hidden" name="id" value={c.id} />
                            <button name="decision" value="confirm" className={btn}>Confirm</button>
                            <button name="decision" value="reject" className={`${btn} !border-chili text-chili hover:!bg-chili`}>Reject</button>
                          </form>
                        ) : (
                          <Tag tone={c.status === "confirmed" ? "leaf" : "chili"}>{c.status}</Tag>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Community campaigns</h1>
            <table className="mt-8 w-full text-left text-[14px]">
              <thead className="border-b border-ink">
                <tr className="eyebrow">
                  <th className="py-3 font-normal">Campaign</th>
                  <th className="font-normal">Status</th>
                  <th className="font-normal">Funded</th>
                  <th className="text-right font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {camps.map((c) => (
                  <tr key={c.id}>
                    <td className="py-4 pr-4">
                      <Link href={`/campaigns/${c.id}`} className="link-u">
                        {c.title}
                      </Link>
                      <p className="text-[12px] text-muted">{c.organizer} · {c.location}</p>
                    </td>
                    <td><Tag>{c.status.replace("_", " ")}</Tag></td>
                    <td className="num">{c.fundedMeals}/{c.targetMeals}{c.pledgedMeals ? ` (+${c.pledgedMeals})` : ""}</td>
                    <td className="text-right">
                      {c.status === "pending_verification" && (
                        <form action={campaignStatusAction} className="inline-flex gap-2">
                          <input type="hidden" name="id" value={c.id} />
                          <button name="status" value="funding" className={btn}>Approve</button>
                          <button name="status" value="rejected" className={`${btn} !border-chili text-chili hover:!bg-chili`}>Reject</button>
                        </form>
                      )}
                      {(["ready", "preparing", "distribution"] as const).includes(c.status as "ready") && (
                        <form action={campaignStatusAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <button name="status" value={{ ready: "preparing", preparing: "distribution", distribution: "completed" }[c.status as "ready"]} className={btn}>
                            {{ ready: "Mark preparing", preparing: "Mark distributing", distribution: "Mark completed" }[c.status as "ready"]}
                          </button>
                        </form>
                      )}
                      {c.status !== "pending_verification" && c.status !== "rejected" && (
                        <form action={evidenceAction} className="mt-2 inline-flex gap-2">
                          <input type="hidden" name="id" value={c.id} />
                          <input name="label" placeholder="Add verified evidence…" className="w-44 border-b border-line-strong bg-transparent py-1 text-[12px] outline-none" />
                          <button className={btn}>Add</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {tab === "rescue" && (
          <>
            <h1 className="font-semibold tracking-[-0.03em] text-3xl">Food rescue</h1>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {rescue.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-[14px]">
                  <div>
                    <p>{r.food}</p>
                    <p className="text-[12px] text-muted">
                      {r.kitchen} · {r.area}
                      {r.contact && ` · ${r.contact}`}{r.requestedBy && ` · requested by ${r.requestedBy}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Tag>{r.status}</Tag>
                    {(r.status === "requested" || r.status === "approved") && (
                      <form action={rescueStatusAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button name="status" value={r.status === "requested" ? "approved" : "collected"} className={btn}>
                          {r.status === "requested" ? "Approve pickup" : "Confirm collected"}
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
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
