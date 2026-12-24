"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Send } from "lucide-react";
import { offerAction, offerStatusAction, sendMessageAction } from "../actions";
import type { Message, Offer, OfferStatus } from "@/lib/chat";

type Side = "user" | "business" | "admin";
const steps: OfferStatus[] = ["offered", "accepted", "preparing", "completed"];
const label: Record<OfferStatus, string> = { offered: "Offered", accepted: "Accepted", declined: "Declined", preparing: "Preparing", completed: "Completed", cancelled: "Cancelled" };
const rs = (n: number) => "Rs " + n.toLocaleString("en-PK");

function StatusButton({ threadId, offerId, status, children, primary }: { threadId: string; offerId: string; status: OfferStatus; children: string; primary?: boolean }) {
  const [st, act, pending] = useActionState(offerStatusAction, null);
  return (
    <form action={act}>
      <input type="hidden" name="threadId" value={threadId} />
      <input type="hidden" name="offerId" value={offerId} />
      <input type="hidden" name="status" value={status} />
      <button disabled={pending} className={`rounded-full px-4 py-2 text-[13px] font-medium disabled:opacity-60 ${primary ? "bg-chili text-white hover:bg-chili-ink" : "border border-line bg-surface text-ink hover:bg-canvas"}`}>
        {pending ? "…" : children}
      </button>
      {st && !st.ok && <p className="mt-1 text-[12px] text-chili">{st.message}</p>}
    </form>
  );
}

function OfferCard({ o, side, threadId }: { o: Offer; side: Side; threadId: string }) {
  const stopped = o.status === "declined" || o.status === "cancelled";
  const at = (s: OfferStatus) => o.history?.find((h) => h.status === s)?.at;
  const reached = steps.indexOf(o.status);
  return (
    <div className="mt-2 rounded-[20px] border border-line bg-surface p-4 text-ink shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">Offer</p>
          <p className="mt-1 text-[15px] font-semibold">{o.items}</p>
          <p className="text-[13px] text-ink-2">
            <span className="num">{o.people}</span> people · <span className="num">{rs(o.price)}</span> · {o.date}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-[12px] font-medium ${stopped ? "bg-canvas text-muted" : o.status === "completed" ? "bg-leaf-soft text-leaf" : "bg-saffron-soft text-ink"}`}>{label[o.status]}</span>
      </div>
      {!stopped ? (
        <ol className="mt-4 grid grid-cols-4 gap-1">
          {steps.map((s, i) => (
            <li key={s} className="text-[11px]">
              <div className={`h-1.5 rounded-full ${i <= reached ? "bg-leaf" : "bg-canvas"}`} />
              <p className={`mt-1 ${i <= reached ? "text-ink" : "text-muted"}`}>{label[s]}</p>
              {at(s) && <p className="num text-muted">{new Date(at(s)!).toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-[13px] text-muted">This offer was {o.status}.</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {side === "user" && o.status === "offered" && (
          <>
            <StatusButton threadId={threadId} offerId={o.id} status="accepted" primary>Accept offer</StatusButton>
            <StatusButton threadId={threadId} offerId={o.id} status="declined">Decline</StatusButton>
          </>
        )}
        {side === "user" && o.status === "accepted" && <StatusButton threadId={threadId} offerId={o.id} status="cancelled">Cancel order</StatusButton>}
        {side === "business" && o.status === "accepted" && <StatusButton threadId={threadId} offerId={o.id} status="preparing" primary>Mark preparing</StatusButton>}
        {side === "business" && o.status === "preparing" && <StatusButton threadId={threadId} offerId={o.id} status="completed" primary>Mark completed</StatusButton>}
        {side === "business" && ["offered", "accepted", "preparing"].includes(o.status) && <StatusButton threadId={threadId} offerId={o.id} status="cancelled">Cancel</StatusButton>}
      </div>
    </div>
  );
}

function OfferForm({ threadId }: { threadId: string }) {
  const [st, act, pending] = useActionState(offerAction, null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (st?.ok) { ref.current?.reset(); setOpen(false); }
  }, [st]);
  if (!open) return <button onClick={() => setOpen(true)} className="rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium hover:bg-canvas">Send an offer</button>;
  const f = "w-full rounded-[12px] border border-line bg-surface px-3 py-2 text-[14px] outline-none focus:border-ink";
  return (
    <form ref={ref} action={act} className="grid gap-2 rounded-[20px] border border-line bg-surface p-4 shadow-card sm:grid-cols-2">
      <input type="hidden" name="threadId" value={threadId} />
      <label className="sm:col-span-2 text-[12px] text-muted">What you will make<input name="items" className={f} placeholder="Chicken biryani, raita, salad" /></label>
      <label className="text-[12px] text-muted">People<input name="people" type="number" min={1} className={f} placeholder="10" /></label>
      <label className="text-[12px] text-muted">Total price (Rs)<input name="price" type="number" min={1} className={f} placeholder="8000" /></label>
      <label className="text-[12px] text-muted">Date<input name="date" type="date" className={f} /></label>
      <div className="flex items-end gap-2">
        <button disabled={pending} className="rounded-full bg-chili px-4 py-2 text-[13px] font-medium text-white hover:bg-chili-ink disabled:opacity-60">{pending ? "Sending…" : "Send offer"}</button>
        <button type="button" onClick={() => setOpen(false)} className="px-2 text-[13px] text-muted">Cancel</button>
      </div>
      {st && !st.ok && <p className="sm:col-span-2 text-[13px] text-chili">{st.message}</p>}
    </form>
  );
}

export function ThreadView({ threadId, side, messages }: { threadId: string; side: Side; messages: Message[] }) {
  const router = useRouter();
  const [st, act, pending] = useActionState(sendMessageAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  useEffect(() => {
    if (st?.ok) formRef.current?.reset();
  }, [st]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const mine = (m: Message) => m.from === side;

  return (
    <div className="mt-5">
      <div className="grid gap-3 rounded-[24px] bg-canvas p-4">
        {messages.length === 0 && <p className="py-8 text-center text-[14px] text-muted">No messages yet.</p>}
        {messages.map((m) =>
          m.from === "system" ? (
            <p key={m.id} className="text-center text-[12px] text-muted">{m.text}</p>
          ) : (
            <div key={m.id} className={`flex ${mine(m) ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[85%]">
                <p className={`mb-1 text-[11px] text-muted ${mine(m) ? "text-right" : ""}`}>
                  {m.senderName} · <span className="num">{new Date(m.at).toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit" })}</span>
                </p>
                {m.offer ? (
                  <OfferCard o={m.offer} side={side} threadId={threadId} />
                ) : (
                  <div className={`whitespace-pre-wrap rounded-[18px] px-4 py-2.5 text-[14px] ${mine(m) ? "bg-ink text-white" : "bg-surface text-ink shadow-card"}`}>{m.text}</div>
                )}
              </div>
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      {side !== "admin" && (
        <div className="mt-4 grid gap-3">
          {side === "business" && <OfferForm threadId={threadId} />}
          <form ref={formRef} action={act} className="flex items-end gap-2">
            <input type="hidden" name="threadId" value={threadId} />
            <textarea name="text" rows={2} maxLength={2000} placeholder="Write a message…" className="min-h-[52px] flex-1 resize-none rounded-[18px] border border-line bg-surface px-4 py-3 text-[14px] outline-none focus:border-ink"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
            <button disabled={pending} aria-label="Send" className="grid size-12 place-items-center rounded-full bg-chili text-white hover:bg-chili-ink disabled:opacity-60">
              {pending ? <Loader2 className="size-4 animate-spin" /> : st?.ok ? <Check className="size-4" /> : <Send className="size-4" />}
            </button>
          </form>
          {st && !st.ok && <p className="text-[13px] text-chili">{st.message}</p>}
        </div>
      )}
    </div>
  );
}
