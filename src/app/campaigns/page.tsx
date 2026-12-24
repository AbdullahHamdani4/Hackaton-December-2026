import Image from "next/image";
import Link from "next/link";
import { photos } from "@/lib/photos";
import { campaigns } from "@/lib/store";
import { Container, PageHead, Progress, Tag } from "@/components/ui";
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

export default async function Campaigns() {
  const list = (await campaigns()).filter((c) => !["rejected", "draft", "pending_verification", "cancelled"].includes(c.status));
  return (
    <>
      <PageHead eyebrow="Sponsor a meal" title={<>Feed a neighbourhood, <em>one meal at a time.</em></>}>
        Community organisers set a meal target and a date. You fund as many meals as you like.
        Every campaign shows its evidence — and who verified it.
      </PageHead>
      <Container className="mt-10 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-8">
        {list.length === 0 && (
          <div className="rounded-[22px] bg-surface p-10 text-center shadow-card">
            <p className="text-[18px] font-semibold">No live campaigns yet.</p>
            <p className="mt-2 text-[14px] text-muted">Start one with the form — FOODGRID reviews it, then it opens for sponsors.</p>
          </div>
        )}
        <ul className="grid gap-5 sm:grid-cols-2">
          {list.map((c, i) => {
            const pct = Math.round((c.fundedMeals / c.targetMeals) * 100);
            const img = [photos.plates, photos.catering, photos.rescue][i % 3];
            return (
              <li key={c.id}>
                <Link href={`/campaigns/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-surface shadow-card lift">
                  <div className="relative h-40 overflow-hidden bg-canvas-2">
                    <Image src={img.src} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute left-4 top-4 flex gap-1.5">
                      <Tag tone={c.status === "completed" ? "leaf" : c.status === "pending_verification" ? "line" : "saffron"}>{statusLabel[c.status]}</Tag>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[12.5px] text-muted">
                      {c.location} · {new Date(c.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </p>
                    <h2 className="mt-1.5 text-[19px] font-semibold leading-snug tracking-tight group-hover:text-chili transition-colors">{c.title}</h2>
                    <p className="mt-1.5 text-[13.5px] text-ink-2">
                      {c.menu} · <span className="num">Rs {c.mealPrice}</span> / meal
                    </p>
                    <div className="mt-auto pt-6">
                      <Progress value={pct} tone={c.status === "completed" ? "leaf" : "saffron"} />
                      <div className="mt-2 flex justify-between text-[12.5px]">
                        <span className="num font-medium">
                          {c.fundedMeals}/{c.targetMeals} meals
                        </span>
                        <span className="num text-muted">{pct}%</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        </div>

        <aside className="md:col-span-4">
          <div className="card p-6">
            <h2 className="font-semibold tracking-[-0.03em] text-2xl">Start a campaign</h2>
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
