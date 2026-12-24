import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, PlayCircle } from "lucide-react";
import { currentAccount } from "@/lib/auth";
import { isVerified, profiles } from "@/lib/profiles";
import { photos } from "@/lib/photos";
import { getCampaign, pledgesFor, statusLabel } from "@/lib/campaigns";
import { Container, Progress, Tag } from "@/components/ui";
import { Gate } from "@/components/gate";
import { CampaignForm, Field, FundForm, MiniForm, PhotoPicker, input } from "@/components/campaign-forms";
import { advanceAction, decidePledgeAction, pledgeAction, proofAction, respondRequestAction, reviewCampaignAction } from "../actions";

export const dynamic = "force-dynamic";

const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export default async function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  const { id } = await params;
  const [c, me] = await Promise.all([getCampaign(id), currentAccount()]);
  if (!c) notFound();

  const isOwner = !!me?.profile && me.profile.role === "business" && isVerified(me.profile) && me.profile.claimSlug === c.businessSlug;
  const isRequester = !!me && c.requesterUid === me.uid;
  const isAdmin = !!me?.isAdmin;
  const isPublic = c.kind === "public" && ["funding", "funded", "cooking", "distributed"].includes(c.status);
  if (!isPublic && !isOwner && !isRequester && !isAdmin) notFound();

  const [all, people] = await Promise.all([pledgesFor(c.id), profiles()]);
  const owner = people.find((p) => p.role === "business" && p.claimSlug === c.businessSlug && isVerified(p));
  const confirmed = all.filter((p) => p.status === "confirmed");
  const mine = me ? all.filter((p) => p.uid === me.uid && p.status !== "rejected") : [];
  const myMeals = mine.reduce((s, p) => s + p.meals, 0);
  const pct = Math.round((c.confirmedMeals / c.targetMeals) * 100);
  const remaining = Math.max(0, c.targetMeals - c.confirmedMeals - c.pledgedMeals);
  const cover = photos.plates;
  const hasProof = !!c.proof.video || c.proof.photos.length > 0;
  const canFund = c.status === "funding" && remaining > 0 && (c.kind === "public" || isRequester);

  return (
    <Container className="py-10 md:py-14">
      <Link href="/campaigns" className="text-[13px] text-muted hover:text-ink">← All campaigns</Link>
      <div className="mt-5 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <div className="relative h-64 overflow-hidden rounded-[24px] bg-canvas-2 md:h-80">
            {c.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.cover} alt="" className="size-full object-cover" />
            ) : (
              <Image src={cover.src} alt="" fill sizes="(min-width:768px) 60vw, 100vw" className="object-cover" priority />
            )}
            <div className="absolute left-4 top-4 flex gap-1.5">
              <Tag tone={c.status === "distributed" ? "leaf" : "saffron"}>{statusLabel[c.status]}</Tag>
              {c.kind === "personal" && <Tag tone="ink">Private request</Tag>}
            </div>
          </div>

          <p className="mt-6 text-[13px] text-muted">
            <Link href={`/business/${c.businessSlug}`} className="font-medium text-ink hover:text-chili">{c.businessName}</Link> · {c.area} · {day(c.date)}
          </p>
          <h1 className="mt-2 text-[32px] font-semibold leading-tight tracking-[-0.03em] md:text-[40px]">{c.title}</h1>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-[14px] sm:grid-cols-3">
            <div><dt className="text-muted">Menu</dt><dd className="mt-0.5 font-medium">{c.menu}</dd></div>
            <div><dt className="text-muted">Per meal</dt><dd className="num mt-0.5 font-medium">{c.mealPrice ? `Rs ${c.mealPrice}` : "Awaiting quote"}</dd></div>
            <div><dt className="text-muted">For</dt><dd className="mt-0.5 font-medium">{c.forWhom}</dd></div>
          </dl>
          {c.note && <p className="mt-5 whitespace-pre-line rounded-2xl bg-canvas p-4 text-[14px] text-ink-2">{c.note}</p>}
          {c.reviewNote && <p className="mt-3 text-[13px] text-chili-ink">FOODGRID note: {c.reviewNote}</p>}

          {myMeals > 0 && (
            <p className="mt-6 flex items-center gap-2 rounded-2xl bg-leaf-soft p-4 text-[14px] text-leaf">
              <CheckCircle2 className="size-4" />
              You funded {myMeals} meal{myMeals === 1 ? "" : "s"}.{" "}
              {c.status === "distributed" ? (hasProof ? "They were served — see the proof below." : "They were served.") : "We'll show you the video once they're served."}
            </p>
          )}

          {hasProof && (
            <section className="mt-10">
              <h2 className="text-[22px] font-semibold tracking-tight">Proof from {c.businessName}</h2>
              {c.proof.note && <p className="mt-2 text-[14px] text-ink-2">{c.proof.note}</p>}
              {c.proof.video && (
                <a href={c.proof.video} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-3 rounded-2xl bg-ink p-4 text-white hover:bg-chili">
                  <PlayCircle className="size-6" /> <span className="font-medium">Watch the video</span>
                  <span className="ml-auto truncate text-[12px] opacity-70">{new URL(c.proof.video).hostname}</span>
                </a>
              )}
              {c.proof.photos.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {c.proof.photos.map((p, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={p} alt={`Proof photo ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover" />
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="mt-10">
            <h2 className="text-[22px] font-semibold tracking-tight">Timeline</h2>
            <ol className="mt-4 space-y-3 border-l border-line pl-5">
              {[...c.timeline].reverse().map((t, i) => (
                <li key={i} className="relative text-[14px]">
                  <span className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-chili" />
                  {t.text}
                  <span className="ml-2 text-[12px] text-muted">{new Date(t.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-5 md:col-span-5">
          <div className="rounded-[24px] bg-surface p-6 shadow-card">
            <Progress value={pct} tone={c.status === "distributed" ? "leaf" : "saffron"} />
            <div className="mt-3 flex items-baseline justify-between">
              <span className="num text-[26px] font-semibold">{c.confirmedMeals}<span className="text-[15px] text-muted">/{c.targetMeals} meals</span></span>
              <span className="num text-[13px] text-muted">{pct}% confirmed</span>
            </div>
            {c.pledgedMeals > 0 && <p className="num mt-1 text-[12.5px] text-muted">+{c.pledgedMeals} pledged, awaiting confirmation</p>}

            <div className="mt-6">
              {canFund ? (
                <Gate id={`fund-${c.id}`} signedIn={!!me}>
                  <FundForm action={pledgeAction} campaignId={c.id} mealPrice={c.mealPrice} remaining={remaining} payTo={owner?.payout ?? null} business={c.businessName} businessSlug={c.businessSlug} fixed={c.kind === "personal"} />
                </Gate>
              ) : (
                <p className="text-[13.5px] text-ink-2">
                  {c.status === "funding" ? "All meals are pledged — waiting for confirmation." : c.status === "requested" ? `Waiting for ${c.businessName} to reply with a price.` : c.status === "pending_review" ? "FOODGRID is reviewing this campaign." : `Status: ${statusLabel[c.status]}.`}
                </p>
              )}
            </div>
          </div>

          {c.kind === "public" && (
            <div className="rounded-[24px] bg-surface p-6 shadow-card">
              <h2 className="text-[16px] font-semibold">Funders</h2>
              {confirmed.length === 0 ? (
                <p className="mt-2 text-[13.5px] text-muted">No confirmed funders yet. Be the first.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line text-[14px]">
                  {confirmed.map((p) => (
                    <li key={p.id} className="flex justify-between py-2">
                      <span>{p.name || "Anonymous"}</span>
                      <span className="num text-muted">{p.meals} meal{p.meals === 1 ? "" : "s"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {isOwner && (
            <div className="rounded-[24px] border border-line-strong p-6">
              <h2 className="text-[16px] font-semibold">Your controls</h2>
              {c.status === "requested" && (
                <div className="mt-4 space-y-3">
                  <p className="text-[13.5px] text-ink-2">
                    {c.requesterName || "A user"} wants {c.targetMeals} meals{c.budget ? ` · budget Rs ${c.budget.toLocaleString()}` : ""}.
                  </p>
                  <MiniForm action={respondRequestAction} fields={{ id: c.id, decision: "accept" }} submit="Accept" tone="chili">
                    <input name="mealPrice" type="number" min={50} required placeholder="Rs per meal" className={`${input} !w-32`} />
                    <input name="note" placeholder="Message (optional)" className={`${input} !w-48`} />
                  </MiniForm>
                  <MiniForm action={respondRequestAction} fields={{ id: c.id, decision: "decline" }} submit="Decline" tone="line" />
                </div>
              )}
              {c.status === "pending_review" && <p className="mt-2 text-[13.5px] text-muted">Waiting for FOODGRID approval.</p>}
              {c.status === "funding" && <p className="mt-2 text-[13.5px] text-muted">Cook once fully funded. Confirm each payment when it reaches your account.</p>}
              {all.some((p) => p.status === "pending") && (
                <ul className="mt-4 space-y-3 text-[13px]">
                  {all.filter((p) => p.status === "pending").map((p) => (
                    <li key={p.id}>
                      <p className="num">{p.name || "Anonymous"} · {p.meals} meals · Rs {p.amount.toLocaleString()} · TxID {p.txId}</p>
                      <div className="mt-1.5 flex gap-2">
                        <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "confirm" }} submit="Received" tone="chili" />
                        <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "reject" }} submit="Not received" tone="line" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {c.status === "funded" && <div className="mt-4"><MiniForm action={advanceAction} fields={{ id: c.id, to: "cooking" }} submit="Start cooking" tone="chili" /></div>}
              {c.status === "cooking" && <div className="mt-4"><MiniForm action={advanceAction} fields={{ id: c.id, to: "distributed" }} submit="Mark as distributed" tone="chili" /></div>}
              {(c.status === "cooking" || c.status === "distributed") && (
                <div className="mt-6">
                  <p className="text-[13.5px] font-medium">Upload proof for funders</p>
                  <div className="mt-3">
                    <CampaignForm action={proofAction} submit="Share proof">
                      <input type="hidden" name="id" value={c.id} />
                      <Field label="Video link" hint="YouTube, Drive, Instagram">
                        <input name="video" type="url" placeholder="https://youtu.be/…" className={input} />
                      </Field>
                      <Field label="Photos" hint="up to 4"><PhotoPicker /></Field>
                      <Field label="Note"><input name="note" placeholder="Served 30 meals at…" className={input} /></Field>
                    </CampaignForm>
                  </div>
                </div>
              )}
            </div>
          )}

          {isAdmin && (c.status === "pending_review" || all.some((p) => p.status === "pending")) && (
            <div className="rounded-[24px] border border-chili/40 p-6">
              <h2 className="text-[16px] font-semibold">Admin</h2>
              {c.status === "pending_review" && (
                <div className="mt-3 flex gap-2">
                  <MiniForm action={reviewCampaignAction} fields={{ id: c.id, decision: "approve" }} submit="Approve" tone="chili" />
                  <MiniForm action={reviewCampaignAction} fields={{ id: c.id, decision: "reject" }} submit="Reject" tone="line" />
                </div>
              )}
              <ul className="mt-3 space-y-3 text-[13px]">
                {all.filter((p) => p.status === "pending").map((p) => (
                  <li key={p.id}>
                    <p className="num">{p.name || "Anonymous"} · {p.meals} meals · Rs {p.amount.toLocaleString()} · TxID {p.txId}</p>
                    <div className="mt-1.5 flex gap-2">
                      <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "confirm" }} submit="Confirm" tone="chili" />
                      <MiniForm action={decidePledgeAction} fields={{ id: p.id, decision: "reject" }} submit="Reject" tone="line" />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </Container>
  );
}
