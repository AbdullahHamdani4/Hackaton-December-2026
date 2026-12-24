import { list, persistent } from "@/lib/db";

export const dynamic = "force-dynamic";

// Reports whether storage is Firestore and reachable. Never returns secrets.
export async function GET() {
  const storage = persistent() ? "firestore" : "memory";
  try {
    const t = Date.now();
    await list("campaigns");
    return Response.json({ ok: true, storage, ms: Date.now() - t });
  } catch (e) {
    return Response.json({ ok: false, storage, error: (e as Error).message.slice(0, 200) }, { status: 500 });
  }
}
