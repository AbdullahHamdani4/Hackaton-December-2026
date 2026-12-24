import "server-only";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { businesses, type Business } from "./businesses";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

// ---------- 1. Parse: Gemini turns free text into a structured brief ----------

export const Brief = z.object({
  meals: z.number().nullable(), // people / servings
  quantity: z.number().nullable(), // item count when not "people", e.g. 10 cookies
  unit: z.string().nullable(), // "people" | "pieces" | "kg" | "boxes" …
  kind: z.enum(["meal", "bakery", "unclear"]).nullable(),
  totalBudget: z.number().nullable(),
  perMealBudget: z.number().nullable(),
  date: z.string().nullable(),
  time: z.string().nullable(),
  location: z.string().nullable(),
  cuisine: z.array(z.string()),
  dishes: z.array(z.string()),
  dietary: z.array(z.string()),
  purpose: z.string().nullable(),
  priorities: z.array(z.string()),
  delivery: z.boolean().nullable(),
  understood: z.boolean(), // false when the text isn't a food request at all
});
export type Brief = z.infer<typeof Brief>;

export const emptyBrief = (): Brief => ({
  meals: null, quantity: null, unit: null, kind: null, totalBudget: null, perMealBudget: null, date: null, time: null,
  location: null, cuisine: [], dishes: [], dietary: [], purpose: null, priorities: [], delivery: null, understood: false,
});

const schema = {
  type: Type.OBJECT,
  properties: {
    meals: { type: Type.NUMBER, nullable: true, description: "Number of people/guests/servings to feed, if stated" },
    quantity: { type: Type.NUMBER, nullable: true, description: "Item count if the order is items not people, e.g. 10 (cookies), 2 (cakes), 5 (kg)" },
    unit: { type: Type.STRING, nullable: true, description: "people, pieces, kg, boxes, cakes, etc." },
    kind: { type: Type.STRING, nullable: true, enum: ["meal", "bakery", "unclear"], description: "bakery for cakes/cookies/bread/sweets/desserts; meal for cooked food" },
    totalBudget: { type: Type.NUMBER, nullable: true, description: "Total budget in PKR" },
    perMealBudget: { type: Type.NUMBER, nullable: true, description: "Per-person or per-item budget in PKR if stated" },
    date: { type: Type.STRING, nullable: true, description: "Date as YYYY-MM-DD if inferable (resolve 'Saturday', 'tomorrow')" },
    time: { type: Type.STRING, nullable: true },
    location: { type: Type.STRING, nullable: true, description: "Delivery area/neighbourhood in Karachi" },
    cuisine: { type: Type.ARRAY, items: { type: Type.STRING } },
    dishes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Specific foods requested, e.g. biryani, chocolate chip cookies" },
    dietary: { type: Type.ARRAY, items: { type: Type.STRING } },
    purpose: { type: Type.STRING, nullable: true },
    priorities: { type: Type.ARRAY, items: { type: Type.STRING } },
    delivery: { type: Type.BOOLEAN, nullable: true },
    understood: { type: Type.BOOLEAN, description: "false if the text is not a food order/request at all (e.g. '.', 'hi', gibberish)" },
  },
  required: ["meals", "quantity", "unit", "kind", "totalBudget", "perMealBudget", "date", "time", "location", "cuisine", "dishes", "dietary", "purpose", "priorities", "delivery", "understood"],
};

const pos = (n: number | null) => (n != null && Number.isFinite(n) && n > 0 ? n : null);

/** Never throws for bad input: returns an empty brief so the UI can ask what's missing. */
export async function parseRequest(text: string): Promise<Brief> {
  if (text.replace(/[^a-z0-9\u0600-\u06FF\u0900-\u097F]/gi, "").length < 2) return emptyBrief();
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("AI is not configured (missing GEMINI_API_KEY)");
  const ai = new GoogleGenAI({ apiKey: key });
  const today = new Date().toISOString().slice(0, 10);
  const res = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Today is ${today}. A customer in Karachi, Pakistan typed a food request (may be English, Roman Urdu or Urdu). Extract it. Amounts are PKR ("Rs", "k" = thousand, "lakh" = 100,000). "10 bando ka khana" = meals 10. Only extract what is stated or clearly implied; use null / empty arrays otherwise. Never invent values.\n\nRequest:\n"""${text}"""`,
    config: { responseMimeType: "application/json", responseSchema: schema, temperature: 0 },
  });
  const raw = Brief.safeParse(JSON.parse(res.text ?? "{}"));
  if (!raw.success) return emptyBrief();
  const b = raw.data;
  b.meals = pos(b.meals) && Math.round(b.meals!);
  b.quantity = pos(b.quantity);
  b.totalBudget = pos(b.totalBudget);
  b.perMealBudget = pos(b.perMealBudget);
  const n = b.meals ?? b.quantity;
  if (!b.perMealBudget && b.totalBudget && n) b.perMealBudget = Math.round(b.totalBudget / n);
  return b;
}

// ---------- 2. Validate: exactly what's missing, with tap-able options ----------

export type Missing = { field: string; question: string; options: string[] };

export function checkBrief(b: Brief) {
  const missing: Missing[] = [];
  const warnings: string[] = [];
  const bakery = b.kind === "bakery";
  if (!b.understood && !b.dishes.length && !b.meals && !b.quantity) {
    missing.push({ field: "food", question: "What would you like to order?", options: ["Biryani for a dawat", "Cake for a birthday", "Office lunch boxes", "Cookies / bakery items", "Karahi & BBQ"] });
  } else if (!b.dishes.length && !b.cuisine.length) {
    missing.push({ field: "food", question: "Which food?", options: bakery ? ["Chocolate chip cookies", "Birthday cake", "Brownies", "Bread & buns"] : ["Biryani", "Karahi", "BBQ", "Pulao", "Desi mix menu"] });
  }
  if (!b.meals && !b.quantity) {
    missing.push(bakery
      ? { field: "quantity", question: "How many?", options: ["6 pieces", "12 pieces", "24 pieces", "1 cake", "2 kg"] }
      : { field: "people", question: "For how many people?", options: ["10 people", "25 people", "50 people", "100 people", "200 people"] });
  }
  if (!b.totalBudget && !b.perMealBudget) {
    missing.push(bakery
      ? { field: "budget", question: "What's your budget?", options: ["Rs 1,500", "Rs 3,000", "Rs 5,000", "Rs 10,000"] }
      : { field: "budget", question: "Budget per person?", options: ["Rs 300 per person", "Rs 500 per person", "Rs 800 per person", "Rs 1,200 per person"] });
  }
  if (!b.date) missing.push({ field: "date", question: "When do you need it?", options: ["Today", "Tomorrow", "This Saturday", "Next week"] });
  if (!b.location) missing.push({ field: "area", question: "Delivery area?", options: ["DHA", "Clifton", "Gulshan-e-Iqbal", "PECHS", "North Nazimabad", "Saddar"] });
  if (b.date && new Date(b.date).getTime() < Date.now() - 86400_000) warnings.push("The date looks like it is in the past.");
  if (!bakery && b.perMealBudget && b.perMealBudget < 150) warnings.push(`Rs ${b.perMealBudget} per person is very low for cooked food in Karachi — expect few matches.`);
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
    .filter((b) =>
      brief.kind === "bakery"
        ? b.type === "bakery" || b.type === "home_chef"
        : b.type !== "bakery" || wanted.some((w) => /cake|dessert|sweet|bak|cookie|brownie|bread/.test(w)),
    )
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
          total: perMeal && (brief.meals ?? brief.quantity) ? Math.round(perMeal * (brief.meals ?? brief.quantity)!) : null,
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
