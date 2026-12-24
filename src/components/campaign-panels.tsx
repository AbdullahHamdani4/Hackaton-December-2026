import Link from "next/link";
import { PlayCircle } from "lucide-react";
import { campaignsForBusiness, campaignsForRequester, pendingForAdmin, pledgesForUser, statusLabel, type Campaign } from "@/lib/campaigns";
import { Progress, Tag } from "@/components/ui";
import { MiniForm } from "@/components/campaign-forms";
import { decidePledgeAction, reviewCampaignAction } from "@/app/campaigns/actions";

const Box = ({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <section className="rounded-[22px] bg-surface p-6 shadow-card">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
    <div className="mt-4">{children}</div>
  </section>
);

function Row({ c, extra }: { c: Campaign; extra?: React.ReactNode }) {
  return (
    <li className="py-3">
      <Link href={`/campaigns/${c.id}`} className="flex items-center justify-between gap-3 hover:text-chili">
        <span className="font-medium">{c.title}</span>
        <Tag tone={c.status === "distributed" ? "leaf" : c.status === "requested" || c.status === "pending_review" ? "chili" : "saffron"}>{statusLabel[c.status]}</Tag>
      </Link>
      <div className="mt-2"><Progress value={(c.confirmedMeals / c.targetMeals) * 100} tone={c.status === "distributed" ? "leaf" : "saffron"} /></div>
      <p className="num mt-1 text-[12px] text-muted">{c.confirmedMeals}/{c.targetMeals} meals · {c.area} · {c.date}{extra}</p>
    </li>
  );
}

/** For a business owner's dashboard: their campaigns + personal requests to them. */
export async function BusinessCampaignPanel({ slug }: { slug: string }) {
  const list = await campaignsForBusiness(slug);
  const requests = list.filter((c) => c.kind === "personal" && c.status === "requested");
  const rest = list.filter((c) => !requests.includes(c));
  return (
    <Box title="Feed-people campaigns" action={<Link href="/campaigns/new" className="rounded-full bg-chili px-4 py-1.5 text-[13px] font-medium text-white hover:bg-chili-ink">Launch</Link>}>
      {requests.length > 0 && (
        <div className="mb-4 rounded-2xl bg-chili-soft p-4">
          <p className="text-[13px] font-medium text-chili-ink">{requests.length} new request{requests.length === 1 ? "" : "s"} to feed people</p>
          <ul className="mt-2 space-y-1 text-[13.5px]">
            {requests.map((c) => (
              <li key={c.id}><Link href={`/campaigns/${c.id}`} className="underline">{c.title}{c.budget ? ` · budget Rs ${c.budget.toLocaleString()}` : ""}</Link></li>
            ))}
          </ul>
        </div>
      )}
      {rest.length === 0 ? (
        <p className="text-[13.5px] text-muted">No campaigns yet. Launch one: say how many people you will feed and the cost per meal.</p>
      ) : (
        <ul className="divide-y divide-line text-[14px]">
          {rest.map((c) => (
            <Row key={c.id} c={c} extra={c.status === "funded" ? " · ready to cook" : c.status === "distributed" && !c.proof.video && !c.proof.photos.length ? " · upload proof" : ""} />
          ))}
        </ul>
      )}
    </Box>
  );
}

/** For any user's dashboard: meals they funded + personal requests they made. */
export async function UserPledgesPanel({ uid }: { uid: string }) {
  const [rows, mine] = await Promise.all([pledgesForUser(uid), campaignsForRequester(uid)]);
  const empty = rows.length === 0 && mine.length === 0;
  return (
    <Box title="Meals you funded" action={<Link href="/campaigns" className="text-[13px] text-chili hover:underline">Browse campaigns</Link>}>
      {empty && <p className="text-[13.5px] text-muted">Nothing yet. Fund a meal (even half) or <Link href="/campaigns/request" className="text-chili underline">ask a restaurant to feed people</Link>.</p>}
      {mine.length > 0 && (
        <div className="mb-4">
          <p className="text-[12.5px] font-medium text-muted">Your requests</p>
          <ul className="divide-y divide-line text-[14px]">
            {mine.map((c) => (
              <Row key={c.id} c={c} extra={c.status === "funding" ? ` · quote Rs ${(c.mealPrice * c.targetMeals).toLocaleString()} — pay now` : ""} />
            ))}
          </ul>
        </div>
      )}
      {rows.length > 0 && (
        <ul className="divide-y divide-line text-[14px]">
          {rows.map(({ pledge: p, campaign: c }) => {
            const served = c?.status === "distributed";
            const proof = c && (c.proof.video || c.proof.photos.length > 0);
            return (
              <li key={p.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <Link href={c ? `/campaigns/${c.id}` : "#"} className="font-medium hover:text-chili">{c?.title ?? "Campaign"}</Link>
                  <Tag tone={p.status === "confirmed" ? "leaf" : p.status === "pending" ? "saffron" : "chili"}>
                    {p.status === "pending" ? "Checking payment" : p.status === "confirmed" ? "Confirmed" : "Payment not found"}
                  </Tag>
                </div>
                <p className="num mt-1 text-[12.5px] text-muted">{p.meals} meal{p.meals === 1 ? "" : "s"} · Rs {p.amount.toLocaleString()} · TxID {p.txId}</p>
                {served && p.status === "confirmed" && (
                  <Link href={`/campaigns/${c!.id}`} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-leaf">
                    <PlayCircle className="size-4" /> Your {p.meals} meal{p.meals === 1 ? " was" : "s were"} served{proof ? " — watch the video" : ""}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Box>
  );
}

/** For /admin: campaigns awaiting review and pledges awaiting payment confirmation. */
export async function AdminCampaignQueue() {
  const { campaigns, pledges } = await pendingForAdmin();
  return (
    <div className="space-y-5">
      <Box title={`Campaigns to review (${campaigns.length})`}>
        {campaigns.length === 0 ? <p className="text-[13.5px] text-muted">Nothing waiting.</p> : (
          <ul className="divide-y divide-line text-[14px]">
            {campaigns.map((c) => (
              <li key={c.id} className="py-3">
                <Link href={`/campaigns/${c.id}`} className="font-medium hover:text-chili">{c.title}</Link>
                <p className="num mt-0.5 text-[12.5px] text-muted">{c.businessName} · {c.targetMeals} × Rs {c.mealPrice} · {c.area} · {c.date}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <MiniForm action={reviewCampaignAction} fields={{ id: c.id, decision: "approve" }} submit="Approve" tone="chili" />
                  <MiniForm action={reviewCampaignAction} fields={{ id: c.id, decision: "reject" }} submit="Reject" tone="line">
                    <input name="note" placeholder="Reason" className="rounded-full border border-line-strong bg-transparent px-3 py-1.5 text-[12.5px] outline-none" />
                  </MiniForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Box>
      <Box title={`Payments to confirm (${pledges.length})`}>
        {pledges.length === 0 ? <p className="text-[13.5px] text-muted">Nothing waiting.</p> : (
          <ul className="divide-y divide-line text-[14px]">
            {pledges.map(({ pledge: p, campaign: c }) => (
              <li key={p.id} className="py-3">
                <p className="num"><span className="font-medium">Rs {p.amount.toLocaleString()}</span> · TxID <span className="font-medium">{p.txId}</span> · {p.meals} meals · {p.name || "Anonymous"}</p>
                <p className="mt-0.5 text-[12.5px] text-muted">{c ? <Link href={`/campaigns/${c.id}`} className="hover:text-chili">{c.title}</Link> : "Unknown campaign"} · {new Date(p.createdAt).toLocaleString("en-GB")}</p>
                <div className="mt-2 flex gap-2">
                  <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "confirm" }} submit="Confirm received" tone="chili" />
                  <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "reject" }} submit="Not received" tone="line" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Box>
    </div>
  );
}
