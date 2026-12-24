"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Check, ImagePlus, Loader2, X } from "lucide-react";
import { shrinkImage } from "@/lib/shrink-image";

type State = { ok: boolean; message: string; id?: string } | null;
type Action = (s: State, f: FormData) => Promise<State>;

export const input =
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-[14.5px] outline-none focus:border-ink placeholder:text-muted";

function Submit({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`inline-flex items-center justify-center gap-2 rounded-full bg-chili px-5 py-2.5 text-[14px] font-medium text-white hover:bg-chili-ink disabled:opacity-60 ${className}`}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

function Msg({ s }: { s: State }) {
  if (!s) return null;
  return <p className={`text-[13px] ${s.ok ? "text-leaf" : "text-chili-ink"}`}>{s.message}</p>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium">{label}</span>
      {hint && <span className="ml-2 text-[12px] text-muted">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

/** Picks images, shrinks them in the browser, submits them as hidden `photos` fields. */
export function PhotoPicker({ max = 4, label = "Add photos" }: { max?: number; label?: string }) {
  const [list, setList] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div>
      {list.map((p, i) => (
        <input key={i} type="hidden" name="photos" value={p} />
      ))}
      <div className="flex flex-wrap gap-2">
        {list.map((p, i) => (
          <div key={i} className="relative size-20 overflow-hidden rounded-xl bg-canvas-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt="" className="size-full object-cover" />
            <button type="button" onClick={() => setList(list.filter((_, j) => j !== i))} aria-label="Remove photo" className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ink/70 text-white">
              <X className="size-3" />
            </button>
          </div>
        ))}
        {list.length < max && (
          <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line-strong text-muted hover:border-ink">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            <span className="sr-only">{label}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = [...(e.target.files ?? [])].slice(0, max - list.length);
                e.target.value = "";
                setBusy(true);
                setMsg("");
                const out: string[] = [];
                for (const f of files) {
                  try {
                    let d = await shrinkImage(f);
                    if (d.length > 700_000) d = await shrinkImage(f, 800, 0.6);
                    if (d.length <= 700_000) out.push(d);
                    else setMsg("One photo was too large even after shrinking.");
                  } catch {
                    setMsg("Could not read one of the photos.");
                  }
                }
                setList((l) => [...l, ...out]);
                setBusy(false);
              }}
            />
          </label>
        )}
      </div>
      {msg && <p className="mt-1 text-[12px] text-chili-ink">{msg}</p>}
    </div>
  );
}

/** Generic form with result message; on success with an id, shows a link to the campaign. */
export function CampaignForm({ action, submit, children, done }: { action: Action; submit: string; children: React.ReactNode; done?: string }) {
  const [state, run] = useActionState(action, null);
  if (state?.ok && state.id)
    return (
      <div className="rounded-2xl bg-leaf-soft p-5 text-[14px] text-leaf">
        <p className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0" /> {state.message}</p>
        <Link href={`/campaigns/${state.id}`} className="mt-3 inline-block font-medium underline">{done ?? "Open it"}</Link>
      </div>
    );
  return (
    <form action={run} className="space-y-5">
      {children}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <Submit>{submit}</Submit>
        <Msg s={state} />
      </div>
    </form>
  );
}

/** Small inline form for one-click actions (approve, confirm, mark cooking…). */
export function MiniForm({ action, fields, submit, tone = "ink", children }: { action: Action; fields: Record<string, string>; submit: string; tone?: "ink" | "chili" | "line"; children?: React.ReactNode }) {
  const [state, run] = useActionState(action, null);
  const cls = { ink: "bg-ink text-white hover:bg-chili", chili: "bg-chili text-white hover:bg-chili-ink", line: "border border-line-strong hover:border-ink" }[tone];
  return (
    <form action={run} className="flex flex-wrap items-center gap-2">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <MiniSubmit cls={cls}>{submit}</MiniSubmit>
      {state && <span className={`text-[12px] ${state.ok ? "text-leaf" : "text-chili-ink"}`}>{state.message}</span>}
    </form>
  );
}

function MiniSubmit({ cls, children }: { cls: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-60 ${cls}`}>
      {pending && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function FundForm({ action, campaignId, mealPrice, remaining, payTo, business, businessSlug, fixed }: { action: Action; campaignId: string; mealPrice: number; remaining: number; payTo: string | null; business: string; businessSlug: string; fixed?: boolean }) {
  const [state, run] = useActionState(action, null);
  const [meals, setMeals] = useState(fixed ? remaining : Math.min(1, remaining));
  const opts = [0.5, 1, 2, 5].filter((n) => n <= remaining);
  const amount = Math.round(meals * mealPrice);
  if (state?.ok)
    return (
      <p className="flex items-start gap-2 rounded-2xl bg-leaf-soft p-4 text-[13.5px] text-leaf">
        <Check className="mt-0.5 size-4 shrink-0" /> {state.message}
      </p>
    );
  return (
    <form action={run} className="space-y-4">
      <input type="hidden" name="campaignId" value={campaignId} />
      <input type="hidden" name="meals" value={meals} />
      {!fixed && (
        <div>
          <p className="text-[13px] font-medium">How many meals?</p>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {opts.map((n) => (
              <button key={n} type="button" onClick={() => setMeals(n)} className={`num rounded-full border py-2 text-[13.5px] ${meals === n ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink"}`}>
                {n === 0.5 ? "½" : n}
              </button>
            ))}
            <input
              type="number"
              step={0.5}
              min={0.5}
              max={remaining}
              value={meals}
              onChange={(e) => setMeals(Math.max(0.5, Math.min(remaining, Math.round((Number(e.target.value) || 0.5) * 2) / 2)))}
              aria-label="Custom number of meals"
              className="num rounded-full border border-line-strong bg-transparent py-2 text-center text-[13.5px] outline-none focus:border-ink"
            />
          </div>
        </div>
      )}
      <input name="name" placeholder="Name to show (blank = Anonymous)" maxLength={60} className={input} />
      <div className="rounded-2xl bg-canvas p-4 text-[13px]">
        <p className="font-medium">
          1. Send <span className="num">Rs {amount.toLocaleString()}</span> to
        </p>
        {payTo ? (
          <p className="num mt-1.5 text-ink-2">{business} · {payTo}</p>
        ) : (
          <p className="mt-1.5 text-ink-2">
            {business} hasn&apos;t added a payment account yet.{" "}
            <a href={`/business/${businessSlug}`} className="font-medium text-chili underline">Message the restaurant for payment details</a>.
          </p>
        )}
        <p className="mt-1.5 text-[12px] text-muted">You pay the restaurant directly. FOODGRID never holds the money.</p>
        <p className="mt-3 font-medium">2. Paste the transaction ID below</p>
      </div>
      <input name="txId" required minLength={4} placeholder="Transaction ID (e.g. NP12345678)" className={input} />
      <div className="flex items-center justify-between gap-3">
        <span className="num text-[22px] font-semibold">Rs {amount.toLocaleString()}</span>
        <Submit>{fixed ? "I've paid" : `Fund ${meals} meal${meals === 1 ? "" : "s"}`}</Submit>
      </div>
      <p className="text-[11.5px] text-muted">Your meals fill the bar once the restaurant confirms it received your transfer.</p>
      <Msg s={state} />
    </form>
  );
}
