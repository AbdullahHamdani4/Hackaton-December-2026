import { NextResponse } from "next/server";
import { z } from "zod";
import { GEMINI_MODEL, checkBrief, parseRequest, rank } from "@/lib/catering";
import { rateLimit } from "@/lib/rate-limit";

const Body = z.object({ text: z.string().trim().min(10, "Tell us a little more").max(1500) });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit(`catering:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests — try again in a minute." }, { status: 429 });
  }
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  try {
    const brief = await parseRequest(body.data.text);
    const checks = checkBrief(brief);
    const matches = rank(brief);
    return NextResponse.json({ brief, checks, matches, source: GEMINI_MODEL });
  } catch (e) {
    console.error("catering agent failed", e);
    return NextResponse.json(
      { error: "The AI couldn't read that request right now. Nothing was guessed — please try again." },
      { status: 502 },
    );
  }
}
