"use client";

import { useEffect, useState } from "react";
import { QuoteForm } from "@/components/forms";
import { quoteAction } from "@/app/actions";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp, Check, CircleAlert, CircleHelp, Loader2, Sparkles } from "lucide-react";

type Factor = { name: string; score: number; weight: number; note: string; confirmed: boolean };
type Match = {
  slug: string;
  name: string;
  area: string;
  type: string;
  total: number;
  factors: Factor[];
  estimate: { perMeal: number | null; total: number | null; basis: string };
  unconfirmed: string[];
  why: string[];
};
type Brief = {
  meals: number | null;
  quantity: number | null;
  unit: string | null;
  totalBudget: number | null;
  perMealBudget: number | null;
  date: string | null;
  location: string | null;
  dishes: string[];
  cuisine: string[];
  dietary: string[];
  purpose: string | null;
};
type Missing = { field: string; question: string; options: string[] };
type Result = { brief: Brief; checks: { missing: Missing[]; warnings: string[] }; matches: Match[]; source: string };

const examples = [
  { label: "150-guest event", text: "I need 150 meals for an event on January 10. Total budget Rs 150,000, good-quality biryani delivered to Gulshan-e-Iqbal." },
  { label: "Office lunch", text: "Office lunch for 40 people next Friday in Saddar, around Rs 600 per head, karahi or kababs." },
  { label: "Milad", text: "Milad on 2 Feb for 80 guests in Malir, budget 50k, desi food, needs delivery." },
];

const rs = (n: number | null) => (n == null ? "—" : "Rs " + n.toLocaleString("en-PK"));

function ScoreRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-16 shrink-0" aria-label={`Match score ${value} out of 100`}>
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--canvas-2)" strokeWidth="6" />
        <motion.circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={value >= 70 ? "var(--leaf)" : value >= 50 ? "var(--saffron)" : "var(--chili)"}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * value) / 100 }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}
        />
      </svg>
      <span className="num absolute inset-0 grid place-items-center text-[17px] font-semibold">{value}</span>
    </div>
  );
}

const steps = ["Reading your request", "Pulling out meals, budget, date and area", "Checking kitchens' menus and prices", "Scoring and ranking the best matches"];

function Thinking() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setT((x) => x + 1), 200);
    return () => clearInterval(iv);
  }, []);
  // eases toward 95% over ~12s; jumps to done when the answer arrives
  const pct = Math.min(95, Math.round(100 * (1 - Math.exp(-t / 25))));
  const step = Math.min(steps.length - 1, Math.floor(t / 12));
  return (
    <div className="mt-8 rounded-[22px] bg-surface p-6 shadow-card" role="status" aria-live="polite">
      <div className="flex items-center justify-between text-[14px]">
        <span className="flex items-center gap-2 font-medium">
          <Loader2 className="size-4 animate-spin text-chili" /> {steps[step]}…
        </span>
        <span className="num text-muted">{pct}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-canvas-2">
        <div className="h-full rounded-full bg-chili transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-4 grid gap-1.5 text-[12.5px] sm:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s} className={`flex items-center gap-1.5 ${i < step ? "text-leaf" : i === step ? "text-ink" : "text-muted"}`}>
            {i < step ? <Check className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />} {s}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[12px] text-muted">Usually takes 5–15 seconds.</p>
    </div>
  );
}

export function CateringAgent() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [requested, setRequested] = useState<Record<string, boolean>>({});

  async function run(input = text) {
    if (!input.trim()) return setError("Type what you need, e.g. \"food for 10 people on Saturday in DHA\".");
    setLoading(true);
    setError(null);
    setRes(null);
    try {
      const r = await fetch("/api/catering", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Something went wrong");
      setRes(j);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const briefCells = res
    ? ([
        [res.brief.meals ? "People" : "Quantity", res.brief.meals?.toString() ?? (res.brief.quantity ? `${res.brief.quantity} ${res.brief.unit ?? ""}`.trim() : null)],
        ["Budget", res.brief.totalBudget ? rs(res.brief.totalBudget) : null],
        [res.brief.meals ? "Per person" : "Per item", res.brief.perMealBudget ? rs(res.brief.perMealBudget) : null],
        ["Date", res.brief.date ? new Date(res.brief.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null],
        ["Area", res.brief.location],
      ] as const)
    : [];
  const food = res ? [...res.brief.dishes, ...res.brief.cuisine, ...res.brief.dietary] : [];

  return (
    <div className="mt-4">
      {/* Composer */}
      <div className="rounded-[24px] bg-surface p-2 shadow-lift">
        <label htmlFor="req" className="sr-only">
          Your catering requirement
        </label>
        <textarea
          id="req"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              run();
            }
          }}
          rows={3}
          placeholder="e.g. 150 meals on January 10, Rs 150,000 total, biryani, delivered to Gulshan-e-Iqbal"
          className="block w-full resize-none rounded-[18px] bg-transparent px-5 py-4 text-[18px] leading-relaxed outline-none placeholder:text-muted"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 pb-2">
          <div className="flex flex-wrap gap-1.5">
            {examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setText(ex.text);
                  run(ex.text);
                }}
                className="rounded-full bg-canvas px-3 py-1.5 text-[12.5px] text-ink-2 hover:bg-canvas-2"
              >
                {ex.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => run()}
            disabled={loading}
            aria-label="Find caterers"
            className="inline-flex items-center gap-2 rounded-full bg-chili px-5 py-2.5 text-[14px] font-medium text-white hover:bg-chili-ink disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
            {loading ? "Reading your brief" : "Find caterers"}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-5 flex items-center gap-2 rounded-2xl bg-chili-soft px-4 py-3 text-[14px] text-chili-ink">
          <CircleAlert className="size-4" /> {error}
        </p>
      )}

      {loading && <Thinking />}

      <AnimatePresence>
        {res && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-12 space-y-10">
            {/* Brief */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[20px] font-semibold tracking-tight">What we understood</h2>
                <span className="flex items-center gap-1.5 text-[12px] text-muted">
                  <Sparkles className="size-3.5" /> {res.source}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
                {briefCells.map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-surface px-4 py-3.5 shadow-soft">
                    <p className="text-[12px] text-muted">{k}</p>
                    <p className={`num mt-1 text-[16px] font-medium ${v ? "" : "text-muted/70"}`}>{v ?? "Not given"}</p>
                  </div>
                ))}
              </div>
              {food.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {food.map((f) => (
                    <span key={f} className="rounded-full bg-surface px-3 py-1 text-[13px] shadow-soft">
                      {f}
                    </span>
                  ))}
                </div>
              )}
              {res.checks.missing.length > 0 && (
                <div className="mt-4 rounded-[20px] bg-surface p-5 shadow-card">
                  <p className="text-[15px] font-semibold">{res.matches.length ? "Add these for better matches" : "A few details first"}</p>
                  <div className="mt-4 space-y-4">
                    {res.checks.missing.map((m) => (
                      <div key={m.field}>
                        <p className="text-[13px] text-ink-2">{m.question}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.options.map((o) => (
                            <button
                              key={o}
                              type="button"
                              onClick={() => {
                                const next = `${text.trim()}${text.trim() ? ", " : ""}${o}`;
                                setText(next);
                                run(next);
                              }}
                              className="rounded-full border border-line px-3 py-1.5 text-[13px] hover:border-ink hover:bg-canvas"
                            >
                              {o}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-[12px] text-muted">Tap an option or type it in the box above.</p>
                </div>
              )}
              {res.checks.warnings.length > 0 && (
                <div className="mt-3 rounded-2xl bg-saffron-soft px-4 py-3 text-[14px] text-[#6b4a0e]">
                  {res.checks.warnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                </div>
              )}
            </section>

            {/* Matches */}
            {res.matches.length > 0 && (
            <section>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[20px] font-semibold tracking-tight">Best matches</h2>
                <span className="text-[12px] text-muted">Ranked by FOODGRID data — the AI only reads your request</span>
              </div>
              <ol className="mt-4 space-y-4">
                {res.matches.map((m, i) => (
                  <motion.li
                    key={m.slug}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i }}
                    className="overflow-hidden rounded-[22px] bg-surface shadow-card"
                  >
                    <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_1fr_260px] lg:p-7">
                      <div>
                        <div className="flex items-center gap-4">
                          <ScoreRing value={m.total} />
                          <div>
                            <p className="text-[12px] font-medium text-muted">#{i + 1} match</p>
                            <Link href={`/business/${m.slug}`} className="text-[22px] font-semibold tracking-tight hover:text-chili">
                              {m.name}
                            </Link>
                            <p className="text-[13px] text-muted">{m.area}</p>
                          </div>
                        </div>
                        <ul className="mt-5 space-y-2 text-[14px] text-ink-2">
                          {m.why.map((w) => (
                            <li key={w} className="flex gap-2.5">
                              <Check className="mt-0.5 size-4 shrink-0 text-leaf" /> {w}
                            </li>
                          ))}
                        </ul>
                        {m.unconfirmed.length > 0 && (
                          <div className="mt-4 flex flex-wrap items-center gap-1.5">
                            <CircleHelp className="size-3.5 text-muted" />
                            {m.unconfirmed.map((u) => (
                              <span key={u} className="rounded-full border border-dashed border-line-strong px-2.5 py-0.5 text-[12px] text-muted">
                                {u}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <ul className="space-y-3.5">
                        {m.factors.map((f) => (
                          <li key={f.name}>
                            <div className="flex justify-between text-[12.5px]">
                              <span className="font-medium">{f.name}</span>
                              <span className="num text-muted">{Math.round(f.score * 100)}</span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas-2">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.round(f.score * 100)}%` }}
                                transition={{ duration: 0.7, delay: 0.1 + 0.08 * i }}
                                className={`h-full rounded-full ${f.confirmed ? "bg-ink" : "bg-[repeating-linear-gradient(45deg,var(--line-strong)_0_4px,transparent_4px_7px)]"}`}
                              />
                            </div>
                            <p className="mt-1 text-[12px] text-muted">{f.note}</p>
                          </li>
                        ))}
                      </ul>

                      <div className="flex flex-col rounded-2xl bg-canvas p-5">
                        <p className="text-[12px] text-muted">Indicative cost</p>
                        <p className="num mt-1 text-[28px] font-semibold leading-none">{rs(m.estimate.total)}</p>
                        {m.estimate.perMeal && <p className="num mt-1.5 text-[13px] text-ink-2">{rs(m.estimate.perMeal)} per meal</p>}
                        <p className="mt-3 text-[11.5px] leading-snug text-muted">{m.estimate.basis}</p>
                        <div className="mt-auto pt-4">
                          {requested[m.slug] ? (
                            <QuoteForm
                              action={quoteAction}
                              slug={m.slug}
                              brief={text}
                              meals={res.brief.meals}
                              date={res.brief.date}
                              area={res.brief.location}
                              estimate={m.estimate.total}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRequested((r) => ({ ...r, [m.slug]: true }))}
                              className="w-full rounded-full bg-ink px-4 py-2.5 text-[14px] font-medium text-white hover:bg-chili transition-colors"
                            >
                              Request a quote
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </ol>
            </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
