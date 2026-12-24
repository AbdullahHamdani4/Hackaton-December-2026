import Link from "next/link";
import { campaigns } from "@/lib/store";
import { Container, PageHead, Tag } from "@/components/ui";
import { ActionForm, field } from "@/components/forms";
import { createCampaignAction } from "@/app/actions";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  pending_verification: "Awaiting review",
  published: "Published",
  funding: "Funding",
  ready: "Fully funded",
  preparing: "Preparing",
  distribution: "Distributing",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
  draft: "Draft",
};

export default function Campaigns() {
  const list = campaigns().filter((c) => c.status !== "rejected" && c.status !== "draft");
  return (
    <>
      <PageHead eyebrow="Sponsor a meal" title={<>Feed a neighbourhood, <em>one meal at a time.</em></>}>
        Community organisers set a meal target and a date. You fund as many meals as you like.
        Every campaign shows its evidence — and who verified it.
      </PageHead>
      <Container className="mt-10 grid gap-12 md:grid-cols-12">
        <ul className="divide-y divide-line border-y border-ink md:col-span-8">
          {list.map((c) => {
            const pct = Math.round((c.fundedMeals / c.targetMeals) * 100);
            return (
              <li key={c.id}>
                <Link href={`/campaigns/${c.id}`} className="group block py-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag tone={c.status === "completed" ? "leaf" : c.status === "pending_verification" ? "line" : "saffron"}>
                      {statusLabel[c.status]}
                    </Tag>
                    <span className="eyebrow">
                      {c.location} · {new Date(c.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                    <Tag>Demo</Tag>
                  </div>
                  <h2 className="display mt-4 text-4xl group-hover:text-chili transition-colors">{c.title}</h2>
                  <p className="mt-2 text-[14px] text-ink-2">{c.menu} · Rs {c.mealPrice} per meal</p>
                  <div className="mt-5 h-1.5 bg-paper-2">
                    <div className="h-full bg-saffron" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="num mt-2 text-[12px] text-muted">
                    {c.fundedMeals} of {c.targetMeals} meals funded · {pct}%
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        <aside className="md:col-span-4">
          <div className="border border-ink bg-card p-6">
            <h2 className="display text-3xl">Start a campaign</h2>
            <p className="mt-2 text-[13px] text-muted">Reviewed by FOODGRID before it goes live. No subscription needed.</p>
            <ActionForm action={createCampaignAction} submit="Submit for review" className="mt-6">
              <input name="title" required placeholder="Title — e.g. 100 meals in my father's name" className={field} />
              <input name="purpose" placeholder="Who is it for?" className={field} />
              <input name="organizer" placeholder="Organiser / organisation" className={field} />
              <input name="location" required placeholder="Distribution area" className={field} />
              <input name="menu" placeholder="Menu — e.g. chicken biryani" className={field} />
              <div className="grid grid-cols-2 gap-4">
                <input name="targetMeals" type="number" required min={10} placeholder="Meals" className={field} />
                <input name="mealPrice" type="number" required min={100} placeholder="Rs / meal" className={field} />
              </div>
              <input name="date" type="date" required className={field} />
            </ActionForm>
          </div>
        </aside>
      </Container>
    </>
  );
}
