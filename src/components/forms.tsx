"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Check } from "lucide-react";

type State = { ok: boolean; message: string } | null;
type Action = (s: State, f: FormData) => Promise<State>;

function Submit({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] text-paper hover:bg-chili disabled:opacity-60 transition-colors ${className}`}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

function Msg({ s }: { s: State }) {
  if (!s) return null;
  return <p className={`text-[13px] ${s.ok ? "text-leaf" : "text-chili-ink"}`}>{s.message}</p>;
}

export const field =
  "w-full border-b border-line-strong bg-transparent py-2 text-[15px] outline-none focus:border-ink placeholder:text-muted";

export function SponsorForm({ action, campaignId, mealPrice, remaining, bank }: { action: Action; campaignId: string; mealPrice: number; remaining: number; bank: { bank: string; title: string; account: string; iban: string } }) {
  const [state, run] = useActionState(action, null);
  const [meals, setMeals] = useState(Math.min(5, remaining));
  return (
    <form action={run} className="space-y-5">
      <input type="hidden" name="campaignId" value={campaignId} />
      <div className="grid grid-cols-4 gap-2">
        {[1, 5, 10].filter((n) => n <= remaining).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setMeals(n)}
            className={`num rounded-full border py-2 text-[14px] ${meals === n ? "border-ink bg-ink text-paper" : "border-line-strong hover:border-ink"}`}
          >
            {n}
          </button>
        ))}
        <input
          name="meals"
          type="number"
          min={1}
          max={remaining}
          value={meals}
          onChange={(e) => setMeals(Math.max(1, Math.min(remaining, Number(e.target.value) || 1)))}
          aria-label="Custom number of meals"
          className="num rounded-full border border-line-strong bg-transparent py-2 text-center text-[14px] outline-none focus:border-ink"
        />
      </div>
      <input name="name" placeholder="Name to show (blank = Anonymous)" className={field} maxLength={60} />
      <div className="rounded-2xl bg-canvas p-4 text-[13px]">
        <p className="font-medium">
          Transfer <span className="num">Rs {(meals * mealPrice).toLocaleString()}</span> to:
        </p>
        <dl className="num mt-2 space-y-0.5 text-ink-2">
          <div>{bank.bank}</div>
          <div>{bank.title}</div>
          <div>Account {bank.account}</div>
          <div>IBAN {bank.iban}</div>
        </dl>
      </div>
      <input name="reference" required minLength={4} placeholder="Transaction / reference ID" className={field} />
      <div className="flex items-center justify-between">
        <span className="num text-[22px]">Rs {(meals * mealPrice).toLocaleString()}</span>
        <Submit>Sponsor {meals} meal{meals > 1 ? "s" : ""}</Submit>
      </div>
      <p className="text-[11px] text-muted">Meals count toward the goal once FOODGRID confirms your transfer.</p>
      <Msg s={state} />
    </form>
  );
}

export function ActionForm({
  action,
  children,
  submit,
  className = "",
}: {
  action: Action;
  children: React.ReactNode;
  submit: string;
  className?: string;
}) {
  const [state, run] = useActionState(action, null);
  return (
    <form action={run} className={`space-y-4 ${className}`}>
      {children}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Submit>{submit}</Submit>
        <Msg s={state} />
      </div>
    </form>
  );
}

export function QuoteForm({ action, slug, brief, meals, date, area, estimate }: { action: Action; slug: string; brief: string; meals: number | null; date: string | null; area: string | null; estimate: number | null }) {
  const [state, run] = useActionState(action, null);
  if (state?.ok)
    return (
      <p className="flex items-start gap-2 rounded-xl bg-leaf-soft p-3 text-[12.5px] text-leaf">
        <Check className="mt-0.5 size-4 shrink-0" /> {state.message}
      </p>
    );
  return (
    <form action={run} className="space-y-2.5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="brief" value={brief} />
      <input type="hidden" name="meals" value={meals ?? ""} />
      <input type="hidden" name="date" value={date ?? ""} />
      <input type="hidden" name="area" value={area ?? ""} />
      <input type="hidden" name="estimate" value={estimate ?? ""} />
      <input name="name" placeholder="Your name" className={`${field} !text-[13px]`} />
      <input name="phone" required placeholder="Phone (03xx…)" className={`${field} !text-[13px]`} />
      <Submit className="w-full">Send quote request</Submit>
      <Msg s={state} />
    </form>
  );
}