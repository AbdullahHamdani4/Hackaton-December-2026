import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { businesses, type Business } from "./businesses";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

// ---------- 1. Parse: Gemini turns free text into a structured brief ----------

export const Brief = z.object({
  meals: z.number().int().positive().nullable(),
  totalBudget: z.number().positive().nullable(),
  perMealBudget: z.number().positive().nullable(),
  date: z.string().nullable(),
  time: z.string().nullable(),
  location: z.string().nullable(),
  cuisine: z.array(z.string()),
  dishes: z.array(z.string()),
  dietary: z.array(z.string()),
  purpose: z.string().nullable(),
  priorities: z.array(z.string()),
  delivery: z.boolean().nullable(),
});
export type Brief = z.infer<typeof Brief>;

const schema = {
  type: Type.OBJECT,
  properties: {
    meals: { type: Type.INTEGER, nullable: true, description: "Number of meals/servings/guests" },
    totalBudget: { type: Type.NUMBER, nullable: true, description: "Total budget in PKR" },
    perMealBudget: { type: Type.NUMBER, nullable: true, description: "Per-meal budget in PKR if stated" },
    date: { type: Type.STRING, nullable: true, description: "Event date as YYYY-MM-DD if inferable" },
    time: { type: Type.STRING, nullable: true },
    location: { type: Type.STRING, nullable: true, description: "Delivery area/neighbourhood in Karachi" },
    cuisine: { type: Type.ARRAY, items: { type: Type.STRING } },
    dishes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Specific dishes requested, e.g. biryani" },
    dietary: { type: Type.ARRAY, items: { type: Type.STRING } },
    purpose: { type: Type.STRING, nullable: true },
    priorities: { type: Type.ARRAY, items: { type: Type.STRING }, description: "e.g. quality, punctuality, price" },
    delivery: { type: Type.BOOLEAN, nullable: true },
  },
  required: ["meals", "totalBudget", "perMealBudget", "date", "time", "location", "cuisine", "dishes", "dietary", "purpose", "priorities", "delivery"],
};

export async function parseRequest(text: string): Promise<Brief> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("AI is not configured (missing GEMINI_API_KEY)");
  const ai = new GoogleGenAI({ apiKey: key });
  const today = new Date().toISOString().slice(0, 10);
  const res = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Today is ${today}. Extract a catering brief from this customer request in Karachi, Pakistan. Amounts are PKR ("Rs", "k" = thousand, "lakh" = 100,000). Only extract what is stated or clearly implied; use null / empty arrays otherwise. Never invent values.\n\nRequest:\n"""${text}"""`,
    config: { responseMimeType: "application/json", responseSchema: schema, temperature: 0 },
  });
  const parsed = Brief.parse(JSON.parse(res.text ?? "{}"));
  if (!parsed.perMealBudget && parsed.totalBudget && parsed.meals) {
    parsed.perMealBudget = Math.round(parsed.totalBudget / parsed.meals);
  }
  return parsed;
}

// ---------- 2. Validate: missing / contradictory info ----------

export function checkBrief(b: Brief) {
  const missing: string[] = [];
  const warnings: string[] = [];
  if (!b.meals) missing.push("number of meals");
  if (!b.totalBudget && !b.perMealBudget) missing.push("budget");
  if (!b.date) missing.push("event date");
  if (!b.location) missing.push("delivery area");
  if (b.date && new Date(b.date).getTime() < Date.now() - 86400_000) warnings.push("The event date looks like it is in the past.");
  if (b.perMealBudget && b.perMealBudget < 150) warnings.push(`Rs ${b.perMealBudget} per meal is very low for cooked catering in Karachi — expect few or no matches.`);
  if (b.totalBudget && b.perMealBudget && b.meals && Math.abs(b.totalBudget / b.meals - b.perMealBudget) > b.perMealBudget * 0.2)
    warnings.push("Total budget and per-meal budget don't agree; using the per-meal figure.");
  return { missing, warnings };
}

// ---------- 3. Rank: deterministic, transparent, data is the source of truth ----------

export type Factor = { name: string; score: number; weight: number; note: string; confirmed: boolean };
export type Match = {
  slug: string;
  name: string;
  area: string;
  type: Business["type"];
  total: number;
  factors: Factor[];
  estimate: { perMeal: number | null; total: number | null; basis: string };
  unconfirmed: string[];
  why: string[];
};

const norm = (s: string) => s.toLowerCase();

export function rank(brief: Brief): Match[] {
  const wanted = [...brief.dishes, ...brief.cuisine].map(norm);
  const loc = brief.location ? norm(brief.location) : null;

  const results = businesses
    .filter((b) => b.type !== "bakery" || wanted.some((w) => /cake|dessert|sweet|bak/.test(w)))
    .map<Match>((b) => {
      const factors: Factor[] = [];
      const unconfirmed: string[] = [];
      const why: string[] = [];

      // Budget fit — prefer the listed price of the dish the customer asked for
      const dishPrice = (() => {
        if (!b.prices) return null;
        for (const seg of b.prices.split(/[·;]/)) {
          const s = norm(seg);
          if (wanted.some((w) => w.length > 2 && s.includes(w))) {
            const m = s.match(/rs\s*([\d,]+)/);
            if (m) return Number(m[1].replace(/,/g, ""));
          }
        }
        return null;
      })();
      const unit = b.perHead ?? dishPrice ?? b.portionFrom;
      if (unit && brief.perMealBudget) {
        const ratio = brief.perMealBudget / unit;
        const s = ratio >= 1.3 ? 1 : ratio >= 1 ? 0.8 : ratio >= 0.8 ? 0.4 : 0.1;
        factors.push({ name: "Budget fit", score: s, weight: 0.25, confirmed: true, note: `Listed from Rs ${unit.toLocaleString()} vs your Rs ${brief.perMealBudget.toLocaleString()}/meal` });
        if (s >= 0.8) why.push(`Public prices start at Rs ${unit.toLocaleString()}, inside your per-meal budget.`);
      } else {
        factors.push({ name: "Budget fit", score: 0.5, weight: 0.25, confirmed: false, note: "No public price — needs a quotation" });
        unconfirmed.push("price");
      }

      // Quality evidence (Google only for now; FOODGRID verified reviews when available)
      if (b.google) {
        const volume = Math.min(1, Math.log10(b.google.reviews + 1) / 4);
        const s = ((b.google.rating - 3) / 2) * 0.7 + volume * 0.3;
        factors.push({ name: "Quality evidence", score: Math.max(0, s), weight: 0.2, confirmed: true, note: `Google ★${b.google.rating} from ${b.google.reviews.toLocaleString()} reviews` });
        if (b.google.rating >= 4.5) why.push(`Strong Google rating (★${b.google.rating}, ${b.google.reviews.toLocaleString()} reviews).`);
      } else {
        factors.push({ name: "Quality evidence", score: 0.3, weight: 0.2, confirmed: false, note: "No rated reviews found yet" });
        unconfirmed.push("reviews");
      }

      // Catering / capacity
      if (b.catering) {
        factors.push({ name: "Bulk / catering", score: 0.9, weight: 0.2, confirmed: true, note: b.capacity ?? "Publicly offers bulk or catering orders" });
        why.push("Publicly takes bulk or catering orders.");
      } else {
        factors.push({ name: "Bulk / catering", score: 0.3, weight: 0.2, confirmed: false, note: "Catering not advertised — ask first" });
        unconfirmed.push("catering capacity");
      }
      if (brief.meals && !b.maxMeals) unconfirmed.push(`capacity for ${brief.meals} meals`);

      // Menu match
      const hay = norm(`${b.specialty} ${b.dishes.join(" ")}`);
      const hits = wanted.filter((w) => w.split(/\s+/).some((t) => t.length > 2 && hay.includes(t)));
      const menuScore = wanted.length ? hits.length / wanted.length : 0.5;
      factors.push({ name: "Menu match", score: menuScore, weight: 0.25, confirmed: true, note: wanted.length ? (hits.length ? `Matches: ${hits.join(", ")}` : "No listed dish matches your request") : "No dish preference given" });
      if (hits.length) why.push(`Menu includes ${hits.join(", ")}.`);

      // Area
      const sameArea = loc && norm(b.area).split(/[\s,]+/).some((t) => t.length > 3 && loc.includes(t));
      factors.push({ name: "Area", score: sameArea ? 1 : 0.5, weight: 0.1, confirmed: !!sameArea, note: sameArea ? `Based in ${b.area}` : `Based in ${b.area} — delivery to ${brief.location ?? "your area"} unconfirmed` });
      if (!sameArea) unconfirmed.push("delivery to your area");

      unconfirmed.push("availability on your date");

      const total = factors.reduce((s, f) => s + f.score * f.weight, 0);
      const perMeal = unit ?? null;
      return {
        slug: b.slug,
        name: b.name,
        area: b.area,
        type: b.type,
        total: Math.round(total * 100),
        factors,
        estimate: {
          perMeal,
          total: perMeal && brief.meals ? perMeal * brief.meals : null,
          basis: !perMeal
            ? "No public price — request a quotation"
            : dishPrice
              ? "Publicly listed price of the requested dish × meals — indicative only, not a quote"
              : "Lowest publicly listed item price × meals — indicative only, not a quote",
        },
        unconfirmed: [...new Set(unconfirmed)],
        why,
      };
    });

  return results.sort((a, b) => b.total - a.total).slice(0, 3);
}
