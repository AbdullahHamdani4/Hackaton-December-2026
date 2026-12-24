import { NextResponse } from "next/server";
import { z } from "zod";
import { GEMINI_MODEL, checkBrief, emptyBrief, parseRequest, rank } from "@/lib/catering";
import { rateLimit } from "@/lib/rate-limit";

const Body = z.object({ text: z.string().trim().min(1, "Type what you need").max(1500) });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`catering:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests — try again in a minute." }, { status: 429 });
  }
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  let brief;
  try {
    brief = await parseRequest(body.data.text);
  } catch (e) {
    console.error("catering parse failed", e);
    brief = emptyBrief();
  }
  try {
    const checks = checkBrief(brief);
    // Only rank once we know at least what food and roughly how much.
    const ready = !checks.missing.some((m) => m.field === "food" || m.field === "people" || m.field === "quantity");
    const matches = ready ? rank(brief) : [];
    return NextResponse.json({ brief, checks, matches, source: GEMINI_MODEL });
  } catch (e) {
    console.error("catering agent failed", e);
    return NextResponse.json(
      { error: "Something went wrong ranking kitchens. Please try again." },
      { status: 502 },
    );
  }
}
