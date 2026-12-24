import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, KeyRound, MapPin, Phone } from "lucide-react";
import { currentAccount } from "@/lib/auth";
import { isVerified } from "@/lib/profiles";
import { getListing, pickupsForListing, pkDateTime, pkTime, storageLabel, timeLeft, type Pickup, type Step } from "@/lib/leftovers";
import { Container, Tag } from "@/components/ui";
import { ActionForm, field } from "@/components/forms";
import { Gate } from "@/components/gate";
import { cancelAction, confirmAction, decideAction, requestPickupAction } from "../actions";

export const dynamic = "force-dynamic";

const tone = { pending: "saffron", accepted: "leaf", collected: "ink", declined: "line", cancelled: "line", expired: "line" } as const;

function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-2 border-l border-line pl-4">
      {steps.map((s, i) => (
        <li key={i} className="text-[13px]">
          <span className="num text-muted">{pkDateTime(s.at)}</span> {s.text}
          {s.by && <span className="text-muted"> ({s.by})</span>}
        </li>
      ))}
    </ol>
  );
}

function CancelForm({ kind, id, listingId }: { kind: "listing" | "pickup"; id: string; listingId: string }) {
  return (
    <details className="mt-3 text-[13px]">
      <summary className="cursor-pointer text-muted hover:text-chili">Cancel {kind === "listing" ? "listing" : "request"}</summary>
      <ActionForm action={cancelAction} submit="Confirm cancel" className="mt-2">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="listingId" value={listingId} />
        <input name="reason" required placeholder="Reason (shown to the other side)" className={field} maxLength={200} />
      </ActionForm>
    </details>
  );
}

export default async function ListingPage({ params }: PageProps<"/rescue/[id]">) {
  const { id } = await params;
  const [l, acc] = await Promise.all([getListing(id), currentAccount()]);
  if (!l) notFound();
  const p = acc?.profile ?? null;
  const pickups = await pickupsForListing(l.id);
  const isOwner = !!p && p.id === l.ownerUid;
  const mine: Pickup[] = p ? pickups.filter((x) => x.ngoUid === p.id) : [];
  const accepted = mine.some((x) => x.status === "accepted" || x.status === "collected");
  const showContact = isOwner || accepted;
  const active = mine.find((x) => x.status === "pending" || x.status === "accepted");
  const open = l.status === "open";

  const blocked =
    p?.role === "ngo" && !isVerified(p)
      ? { title: "Your NGO is awaiting verification", text: "FOODGRID verifies every NGO before it can collect food. We'll notify you once done.", href: "/dashboard", cta: "Go to dashboard" }
      : acc && !p
        ? { title: "Finish your profile", text: "Register your NGO to request food.", href: `/onboarding?next=/rescue/${l.id}`, cta: "Finish profile" }
        : p && p.role !== "ngo"
          ? { title: "Only verified NGOs can request", text: "Food rescue pickups are for registered NGOs. You can still browse and follow listings.", href: "/rescue", cta: "Back to listings" }
          : null;

  return (
    <Container className="max-w-5xl pb-16 pt-10">
      <Link href="/rescue" className="inline-flex items-center gap-1 text-[14px] text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All leftovers
      </Link>
      <div className="mt-6 grid gap-6 md:grid-cols-5">
        <div className="space-y-6 md:col-span-3">
          <div className="rounded-[20px] bg-surface p-6 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-[28px] font-semibold tracking-tight">{l.businessName}</h1>
                <p className="mt-1 flex items-center gap-1 text-[14px] text-muted"><MapPin className="size-4" /> {l.area}</p>
              </div>
              <Tag tone={open ? "chili" : "line"}>
                <Clock className="size-3" /> {open ? timeLeft(l.collectBy) : l.status}
              </Tag>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l.photo && <img src={l.photo} alt="Food" className="mt-5 max-h-72 w-full rounded-[16px] object-cover" />}
            <ul className="mt-5 divide-y divide-line">
              {l.items.map((i, n) => (
                <li key={n} className="flex justify-between py-2 text-[15px]">
                  <span>{i.name}</span>
                  <span className="num text-ink-2">~{i.qty} {i.unit}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Tag>Ready {pkTime(l.readyFrom)}</Tag>
              <Tag>Collect by {pkTime(l.collectBy)}</Tag>
              <Tag>{storageLabel[l.storage]}</Tag>
              {l.allergens && <Tag tone="saffron">Allergens: {l.allergens}</Tag>}
              {l.repeatDaily && <Tag tone="leaf">Repeats daily</Tag>}
            </div>
            {l.notes && <p className="mt-4 text-[14px] text-ink-2">{l.notes}</p>}
            <div className="mt-5 rounded-[14px] bg-canvas p-4 text-[14px]">
              {showContact ? (
                <>
                  <p className="flex items-center gap-2"><MapPin className="size-4" /> {l.address}</p>
                  {l.phone && <p className="mt-1 flex items-center gap-2"><Phone className="size-4" /> {l.phone}</p>}
                </>
              ) : (
                <p className="text-muted">Exact address and phone are shared with the NGO once the business accepts its request.</p>
              )}
            </div>
            {l.cancelReason && <p className="mt-3 text-[13px] text-chili-ink">Cancelled: {l.cancelReason}</p>}
            {isOwner && open && <CancelForm kind="listing" id={l.id} listingId={l.id} />}
          </div>

          <div className="rounded-[20px] bg-surface p-6 shadow-card">
            <h2 className="text-[17px] font-semibold">Timeline</h2>
            <div className="mt-3"><Timeline steps={l.timeline} /></div>
          </div>
        </div>

        <div className="space-y-6 md:col-span-2">
          {/* NGO: own requests + code */}
          {mine.map((x) => (
            <div key={x.id} className="rounded-[20px] bg-surface p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-semibold">Your request</h2>
                <Tag tone={tone[x.status]}>{x.status}</Tag>
              </div>
              <p className="mt-2 text-[14px] text-ink-2">{x.amount} · {x.collector} · ETA {x.eta}</p>
              {x.status === "accepted" && x.code && (
                <div className="mt-4 rounded-[16px] bg-leaf-soft p-4 text-center">
                  <p className="flex items-center justify-center gap-1 text-[13px] text-leaf"><KeyRound className="size-4" /> Pickup code, show it at collection</p>
                  <p className="num mt-1 text-[40px] font-semibold tracking-[0.3em]">{x.code}</p>
                </div>
              )}
              {x.reason && <p className="mt-2 text-[13px] text-muted">Reason: {x.reason}</p>}
              <div className="mt-3"><Timeline steps={x.timeline} /></div>
              {(x.status === "pending" || x.status === "accepted") && <CancelForm kind="pickup" id={x.id} listingId={l.id} />}
            </div>
          ))}

          {/* Request form: NGOs / guests (gated) */}
          {open && !isOwner && !active && (
            <div className="rounded-[20px] bg-surface p-6 shadow-card">
              <h2 className="text-[17px] font-semibold">Request this food</h2>
              <p className="mt-1 text-[13px] text-muted">For verified NGOs. The business accepts or declines.</p>
              <Gate id={`rescue-${l.id}`} signedIn={!!acc} blocked={blocked}>
                <ActionForm action={requestPickupAction} submit="Request" className="mt-4">
                  <input type="hidden" name="listingId" value={l.id} />
                  <input name="amount" placeholder="How much? e.g. All, or 20 servings" className={field} maxLength={60} />
                  <input name="collector" placeholder="Collector name" defaultValue={p?.name ?? ""} className={field} maxLength={60} />
                  <input name="collectorPhone" placeholder="Collector phone, e.g. 0300 1234567" defaultValue={p?.phone ?? ""} className={field} maxLength={30} />
                  <input name="eta" type="time" aria-label="Arrival time" className={field} />
                </ActionForm>
              </Gate>
            </div>
          )}

          {/* Owner: requests to decide + confirm codes */}
          {isOwner && (
            <div className="rounded-[20px] bg-surface p-6 shadow-card">
              <h2 className="text-[17px] font-semibold">Requests ({pickups.length})</h2>
              {pickups.length === 0 && <p className="mt-2 text-[14px] text-muted">No NGO has requested this yet.</p>}
              <ul className="mt-3 space-y-5">
                {pickups.map((x) => (
                  <li key={x.id} className="border-t border-line pt-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{x.ngoName}</p>
                      <Tag tone={tone[x.status]}>{x.status}</Tag>
                    </div>
                    <p className="mt-1 text-[14px] text-ink-2">
                      Wants {x.amount} · {x.collector} ({x.collectorPhone}) · ETA {x.eta}
                    </p>
                    {x.status === "pending" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <ActionForm action={decideAction} submit="Accept">
                          <input type="hidden" name="pickupId" value={x.id} />
                          <input type="hidden" name="listingId" value={l.id} />
                          <input type="hidden" name="decision" value="accept" />
                        </ActionForm>
                        <details className="text-[13px]">
                          <summary className="cursor-pointer py-2.5 text-muted hover:text-chili">Decline</summary>
                          <ActionForm action={decideAction} submit="Decline">
                            <input type="hidden" name="pickupId" value={x.id} />
                            <input type="hidden" name="listingId" value={l.id} />
                            <input type="hidden" name="decision" value="decline" />
                            <input name="reason" placeholder="Reason (optional)" className={field} />
                          </ActionForm>
                        </details>
                      </div>
                    )}
                    {x.status === "accepted" && (
                      <ActionForm action={confirmAction} submit="Confirm collected" className="mt-3">
                        <input type="hidden" name="pickupId" value={x.id} />
                        <input type="hidden" name="listingId" value={l.id} />
                        <input name="code" inputMode="numeric" maxLength={4} placeholder="Enter collector's 4-digit code" className={`${field} num`} />
                        <input name="servings" type="number" min={1} placeholder="Servings handed over (optional)" className={field} />
                      </ActionForm>
                    )}
                    {x.status === "collected" && <p className="mt-2 text-[13px] text-leaf">{x.servings} servings rescued</p>}
                    {(x.status === "pending" || x.status === "accepted") && <CancelForm kind="pickup" id={x.id} listingId={l.id} />}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
