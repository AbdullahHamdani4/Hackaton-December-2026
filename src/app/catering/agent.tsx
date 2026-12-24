"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUpRight, Check, CircleHelp, Loader2 } from "lucide-react";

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
  totalBudget: number | null;
  perMealBudget: number | null;
  date: string | null;
  location: string | null;
  dishes: string[];
  cuisine: string[];
  dietary: string[];
  purpose: string | null;
};
type Result = { brief: Brief; checks: { missing: string[]; warnings: string[] }; matches: Match[]; source: string };

const examples = [
  "I need 150 meals for an event on January 10. Total budget Rs 150,000, good-quality biryani delivered to Gulshan-e-Iqbal.",
  "Office lunch for 40 people next Friday in Saddar, around Rs 600 per head, karahi or kababs.",
  "Milad on 2 Feb for 80 guests in Malir, budget 50k, desi food, needs delivery.",
];

const rs = (n: number | null) => (n == null ? "—" : "Rs " + n.toLocaleString("en-PK"));

export function CateringAgent() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [requested, setRequested] = useState<Record<string, boolean>>({});

  async function run(input = text) {
    if (input.trim().length < 10) return setError("Describe your event in a sentence or two.");
    setLoading(true);
    setError(null);
    setRes(null);
    try {
      const r = await fetch("/api/catering", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: input }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Something went wrong");
      setRes(j);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-10">
      {/* Input */}
      <div className="border border-ink bg-card shadow-[6px_6px_0_0_var(--ink)]">
        <label htmlFor="req" className="eyebrow block border-b border-ink px-5 py-3 !text-ink">
          Your requirement
        </label>
        <textarea
          id="req"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
          }}
          rows={4}
          placeholder="e.g. 150 meals on January 10, Rs 150,000 total, biryani, delivered to Gulshan-e-Iqbal…"
          className="block w-full resize-none bg-transparent px-5 py-4 text-[18px] leading-relaxed outline-none placeholder:text-muted"
        />
        <div className="flex flex-col gap-3 border-t border-line px-5 py-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {examples.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setText(ex);
                  run(ex);
                }}
                className="rounded-full border border-line-strong px-3 py-1 text-[12px] text-ink-2 hover:border-ink"
              >
                Example {i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => run()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] text-paper hover:bg-chili disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />}
            {loading ? "Reading your brief…" : "Find caterers"}
          </button>
        </div>
      </div>

      {error && <p className="mt-6 border-l-2 border-chili pl-4 text-[15px] text-chili-ink">{error}</p>}

      <AnimatePresence>
        {res && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-14 space-y-14">
            {/* Brief */}
            <section>
              <div className="flex items-baseline justify-between border-b border-ink pb-3">
                <h2 className="display text-4xl">The brief</h2>
                <span className="num text-[11px] text-muted">parsed by {res.source}</span>
              </div>
              <div className="grid grid-cols-2 gap-px border-x border-b border-line bg-line md:grid-cols-5">
                {[
                  ["Meals", res.brief.meals?.toString() ?? null],
                  ["Total budget", res.brief.totalBudget ? rs(res.brief.totalBudget) : null],
                  ["Per meal", res.brief.perMealBudget ? rs(res.brief.perMealBudget) : null],
                  ["Date", res.brief.date],
                  ["Area", res.brief.location],
                ].map(([k, v]) => (
                  <div key={k} className="bg-card px-5 py-4">
                    <p className="eyebrow">{k}</p>
                    <p className={`num mt-1 text-[17px] ${v ? "" : "text-muted"}`}>{v ?? "not given"}</p>
                  </div>
                ))}
              </div>
              {[...res.brief.dishes, ...res.brief.cuisine, ...res.brief.dietary].length > 0 && (
                <p className="mt-3 text-[14px] text-ink-2">
                  Food: {[...res.brief.dishes, ...res.brief.cuisine, ...res.brief.dietary].join(" · ")}
                </p>
              )}
              {(res.checks.missing.length > 0 || res.checks.warnings.length > 0) && (
                <div className="mt-4 space-y-1 border-l-2 border-saffron pl-4 text-[14px]">
                  {res.checks.missing.length > 0 && <p>Missing: {res.checks.missing.join(", ")}. Results are less precise without it.</p>}
                  {res.checks.warnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                </div>
              )}
            </section>

            {/* Matches */}
            <section>
              <div className="flex items-baseline justify-between border-b border-ink pb-3">
                <h2 className="display text-4xl">Best matches</h2>
                <span className="text-[12px] text-muted">ranked by FOODGRID data, not by the AI</span>
              </div>
              <ol className="divide-y divide-line">
                {res.matches.map((m, i) => (
                  <li key={m.slug} className="grid gap-8 py-8 md:grid-cols-12">
                    <div className="md:col-span-5">
                      <div className="flex items-baseline gap-4">
                        <span className="num text-[12px] text-muted">0{i + 1}</span>
                        <Link href={`/business/${m.slug}`} className="display text-4xl hover:text-chili">
                          {m.name}
                        </Link>
                      </div>
                      <p className="mt-1 pl-9 text-[13px] text-muted">
                        {m.area} · match score <span className="num text-ink">{m.total}</span>/100
                      </p>
                      <ul className="mt-5 space-y-1.5 pl-9 text-[14px] text-ink-2">
                        {m.why.map((w) => (
                          <li key={w} className="flex gap-2">
                            <Check className="mt-0.5 size-4 shrink-0 text-leaf" /> {w}
                          </li>
                        ))}
                      </ul>
                      {m.unconfirmed.length > 0 && (
                        <p className="mt-4 flex gap-2 pl-9 text-[13px] text-muted">
                          <CircleHelp className="mt-0.5 size-4 shrink-0" /> Unconfirmed: {m.unconfirmed.join(", ")}.
                        </p>
                      )}
                    </div>

                    <div className="md:col-span-4">
                      <ul className="space-y-3">
                        {m.factors.map((f) => (
                          <li key={f.name}>
                            <div className="flex justify-between text-[12px]">
                              <span>
                                {f.name}
                                {!f.confirmed && <span className="text-muted"> · unconfirmed</span>}
                              </span>
                              <span className="num text-muted">{Math.round(f.weight * 100)}%</span>
                            </div>
                            <div className="mt-1 h-1 bg-paper-2">
                              <div className={`h-full ${f.confirmed ? "bg-ink" : "bg-line-strong"}`} style={{ width: `${Math.round(f.score * 100)}%` }} />
                            </div>
                            <p className="mt-1 text-[12px] text-muted">{f.note}</p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="md:col-span-3">
                      <div className="border border-line bg-card p-4">
                        <p className="eyebrow">Indicative cost</p>
                        <p className="num mt-2 text-[24px]">{rs(m.estimate.total)}</p>
                        <p className="num text-[12px] text-muted">{m.estimate.perMeal ? `${rs(m.estimate.perMeal)} / meal` : ""}</p>
                        <p className="mt-2 text-[11px] leading-snug text-muted">{m.estimate.basis}</p>
                      </div>
                      <button
                        type="button"
                        disabled={requested[m.slug]}
                        onClick={() => setRequested((r) => ({ ...r, [m.slug]: true }))}
                        className="mt-3 w-full rounded-full bg-ink px-4 py-2.5 text-[14px] text-paper hover:bg-chili disabled:bg-leaf transition-colors"
                      >
                        {requested[m.slug] ? "Quote requested ✓" : "Request a quotation"}
                      </button>
                      {requested[m.slug] && (
                        <p className="mt-2 text-[11px] text-muted">
                          Demo: saved to your requests. This kitchen hasn&apos;t claimed its listing, so FOODGRID will contact them.
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
